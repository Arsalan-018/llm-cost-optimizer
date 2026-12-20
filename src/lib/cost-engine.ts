import {
  MODELS,
  QUALITY_REQUIREMENT_META,
  TASK_TYPE_META,
  getModelById,
} from "./models";
import type {
  LeverStep,
  ModelOptionComparison,
  ModelSpec,
  QualityRequirement,
  SavingsBand,
  TaskType,
  WorkloadLine,
  WorkloadLineResult,
  WorkloadReport,
} from "./types";

/** Assumed flat committed-use discount offered by Meterline on top of list prices. */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/** Thresholds for conditional UI states required by the product spec. */
export const HIGH_SAVINGS_THRESHOLD_MONTHLY = 1000;
export const HONEST_LOW_SAVINGS_THRESHOLD_MONTHLY = 50;

export const LEVER_ORDER_EXPLANATION: string[] = [
  "1. Baseline — Current monthly spend at published list prices (no caching, no batch, no downgrade).",
  "2. Model downgrade — Switch to the cheapest model whose quality tier meets your task requirement. All later levers run on this target model, never on the replaced one, preventing double-counting.",
  "3. Prompt caching — Applied only on the target model when the repeated prefix meets the provider's minimum token threshold, using realistic 90% hit / 10% write refresh rates.",
  "4. Batch pricing — Applied to the post-cache cost for the share of traffic that can wait up to 24 hours, matching how OpenAI, Anthropic, Google, and Mistral stack batch discounts.",
  "5. Hybrid routing — If a higher-tier model remains selected, estimates shifting a conservative task-specific share of easy requests to the cheapest budget model at the same caching and batch ratios.",
  "6. Committed capacity (Meterline) — Applies an assumed flat 20% discount off the post-optimization list bill on top of all self-serve levers.",
];

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function sanitizePositive(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

/**
 * Uncached, unbatched monthly token cost at standard published list prices.
 */
export function calculateBaseMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const reqs = sanitizePositive(requestsPerMonth);
  const inputTokens = sanitizePositive(avgInputTokens);
  const outputTokens = sanitizePositive(avgOutputTokens);

  const inputCost = (reqs * inputTokens * model.inputPricePer1M) / 1_000_000;
  const outputCost = (reqs * outputTokens * model.outputPricePer1M) / 1_000_000;
  return inputCost + outputCost;
}

/**
 * Monthly caching savings on a specific model, respecting minPrefixTokens and
 * realistic hit/write rates so cache creation costs are never ignored.
 */
export function calculatePromptCachingSavings(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  repeatedPrefixPercent: number,
): number {
  const reqs = sanitizePositive(requestsPerMonth);
  const inputTokens = sanitizePositive(avgInputTokens);
  const share = clampPercent(repeatedPrefixPercent) / 100;

  if (!model.promptCaching.supported || reqs === 0 || share === 0) {
    return 0;
  }

  const repeatedPrefixTokens = inputTokens * share;
  if (repeatedPrefixTokens < model.promptCaching.minPrefixTokens) {
    return 0;
  }

  const hitRate = model.promptCaching.assumedHitRate;
  const effectivePrefixRate =
    hitRate * model.promptCaching.readPricePer1M +
    (1 - hitRate) * model.promptCaching.writePricePer1M;

  const perMillionSavings = model.inputPricePer1M - effectivePrefixRate;
  if (perMillionSavings <= 0) {
    return 0;
  }

  return (reqs * repeatedPrefixTokens * perMillionSavings) / 1_000_000;
}

/**
 * Monthly cost after applying prompt caching and batch discount on a given model.
 * Used consistently for both the target model and candidate comparisons.
 */
export function calculatePostCacheBatchCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixPercent: number,
  batchablePercent: number,
): {
  baseCost: number;
  cachingSavings: number;
  costAfterCaching: number;
  batchSavings: number;
  costAfterBatch: number;
} {
  const baseCost = calculateBaseMonthlyCost(
    model,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
  );
  const cachingSavings = Math.min(
    baseCost,
    calculatePromptCachingSavings(
      model,
      requestsPerMonth,
      avgInputTokens,
      repeatedPrefixPercent,
    ),
  );
  const costAfterCaching = Math.max(0, baseCost - cachingSavings);

  const batchShare = clampPercent(batchablePercent) / 100;
  const batchSavings =
    model.batchDiscount > 0
      ? costAfterCaching * batchShare * model.batchDiscount
      : 0;
  const costAfterBatch = Math.max(0, costAfterCaching - batchSavings);

  return {
    baseCost,
    cachingSavings,
    costAfterCaching,
    batchSavings,
    costAfterBatch,
  };
}

export function doesModelMeetRequirement(
  model: ModelSpec,
  taskType: TaskType,
  requirement: QualityRequirement,
): boolean {
  const tier = model.taskTiers[taskType];
  return QUALITY_REQUIREMENT_META[requirement].allowedTiers.includes(tier);
}

/**
 * Find the cheapest qualifying model by post-cache/post-batch effective cost,
 * falling back to currentModel if it is already the cheapest qualifying option.
 */
export function selectRecommendedModel(
  currentModel: ModelSpec,
  line: WorkloadLine,
  catalog: ModelSpec[] = MODELS,
): ModelSpec {
  const qualifying = catalog.filter((model) =>
    doesModelMeetRequirement(model, line.taskType, line.qualityRequirement),
  );

  if (qualifying.length === 0) {
    return currentModel;
  }

  let bestModel = currentModel;
  let bestCost = calculatePostCacheBatchCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixPercent,
    line.batchablePercent,
  ).costAfterBatch;

  const currentMeetsRequirement = doesModelMeetRequirement(
    currentModel,
    line.taskType,
    line.qualityRequirement,
  );

  if (!currentMeetsRequirement) {
    bestCost = Number.POSITIVE_INFINITY;
  }

  for (const candidate of qualifying) {
    const candidateCost = calculatePostCacheBatchCost(
      candidate,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixPercent,
      line.batchablePercent,
    ).costAfterBatch;

    if (candidateCost + 1e-9 < bestCost) {
      bestCost = candidateCost;
      bestModel = candidate;
    }
  }

  // Only recommend switching if it actually lowers base list cost OR effective cost.
  const currentEffective = calculatePostCacheBatchCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixPercent,
    line.batchablePercent,
  ).costAfterBatch;

  if (currentMeetsRequirement && bestCost >= currentEffective - 1e-6) {
    return currentModel;
  }

  return bestModel;
}

/**
 * Find the cheapest model overall for hybrid easy-request routing.
 */
export function selectRouterSmallModel(
  line: WorkloadLine,
  recommendedModel: ModelSpec,
  catalog: ModelSpec[] = MODELS,
): ModelSpec | null {
  if (line.qualityRequirement === "cheapest_that_works") {
    // Already allowed to downgrade 100% to the cheapest tier; don't double-count routing.
    return null;
  }

  const targetCost = calculatePostCacheBatchCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixPercent,
    line.batchablePercent,
  ).costAfterBatch;

  let cheapest: ModelSpec | null = null;
  let cheapestCost = targetCost;

  for (const candidate of catalog) {
    if (candidate.id === recommendedModel.id) continue;
    const cost = calculatePostCacheBatchCost(
      candidate,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixPercent,
      line.batchablePercent,
    ).costAfterBatch;

    if (cost + 1e-9 < cheapestCost) {
      cheapestCost = cost;
      cheapest = candidate;
    }
  }

  return cheapest;
}

function buildSummaryReason(
  currentModel: ModelSpec,
  recommendedModel: ModelSpec,
  downgradeSavings: number,
  cachingSavings: number,
  batchSavings: number,
  routingSavings: number,
  totalSelfServeSavings: number,
  currentCost: number,
): string {
  if (currentCost === 0) {
    return "Add non-zero monthly requests and tokens to calculate savings.";
  }

  if (totalSelfServeSavings < 1) {
    return `${currentModel.name} is already the most cost-effective qualifying option for this workload profile.`;
  }

  const parts: string[] = [];
  if (downgradeSavings > 0.01 && recommendedModel.id !== currentModel.id) {
    parts.push(`moving to ${recommendedModel.name}`);
  }
  if (cachingSavings > 0.01) {
    parts.push("caching the repeated prefix");
  }
  if (batchSavings > 0.01) {
    parts.push("batching async traffic");
  }
  if (routingSavings > 0.01) {
    parts.push("routing easy requests to a smaller model");
  }

  if (parts.length === 0) {
    return `Current configuration is close to optimal on ${currentModel.name}.`;
  }

  const joined =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

  return `Biggest upside comes from ${joined}, keeping quality aligned with your requirement.`;
}

function buildTopThreeOptions(
  line: WorkloadLine,
  currentModel: ModelSpec,
  recommendedModel: ModelSpec,
  currentMonthlyCost: number,
  catalog: ModelSpec[] = MODELS,
): ModelOptionComparison[] {
  const qualifying = catalog.filter((model) =>
    doesModelMeetRequirement(model, line.taskType, line.qualityRequirement),
  );

  const scored: ModelOptionComparison[] = qualifying
    .map((model) => {
      const { costAfterBatch } = calculatePostCacheBatchCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
        line.repeatedPrefixPercent,
        line.batchablePercent,
      );
      return {
        model,
        qualityTier: model.taskTiers[line.taskType],
        estimatedMonthlyCost: costAfterBatch,
        savingsVsCurrentMonthly: Math.max(0, currentMonthlyCost - costAfterBatch),
        meetsRequirement: true,
        isCurrent: model.id === currentModel.id,
        isRecommended: model.id === recommendedModel.id,
        tradeOff: model.tradeOff,
      };
    })
    .sort((a, b) => a.estimatedMonthlyCost - b.estimatedMonthlyCost);

  const top = scored.slice(0, 3);
  if (!top.some((o) => o.isRecommended)) {
    const rec = scored.find((o) => o.isRecommended);
    if (rec) {
      top.splice(Math.min(2, top.length), 1, rec);
    }
  }
  return top;
}

export function calculateWorkloadLine(
  line: WorkloadLine,
  catalog: ModelSpec[] = MODELS,
): WorkloadLineResult {
  const fallbackModel = catalog[0];
  const currentModel = getModelById(line.modelId) ?? fallbackModel;
  if (!currentModel) {
    throw new Error("Model catalog is empty.");
  }

  // Step 0: Current baseline at standard published list prices.
  const currentMonthlyCost = calculateBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  // Step 1: Model downgrade (all downstream levers operate on recommendedModel).
  const recommendedModel = selectRecommendedModel(currentModel, line, catalog);
  const recommendedBaseCost = calculateBaseMonthlyCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );
  // Guardrail: if recommendedModel has higher base list price only because caching/batch
  // made it cheaper net, downgradeSavings stays 0 (no artificial negative step).
  const downgradeSavingsMonthly =
    recommendedModel.id === currentModel.id
      ? 0
      : Math.max(0, currentMonthlyCost - recommendedBaseCost);

  const effectiveStartAfterDowngrade = currentMonthlyCost - downgradeSavingsMonthly;

  // Step 2: Prompt caching on recommendedModel.
  const cachingSavingsRaw = calculatePromptCachingSavings(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.repeatedPrefixPercent,
  );
  // Reconcile if recommendedModel had higher base price than currentModel (rare edge case)
  const postCacheBatchOnRec = calculatePostCacheBatchCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixPercent,
    line.batchablePercent,
  );

  const netPreCacheDifference =
    recommendedBaseCost - effectiveStartAfterDowngrade;
  const cachingSavingsMonthly = Math.max(
    0,
    Math.min(
      effectiveStartAfterDowngrade,
      cachingSavingsRaw - Math.max(0, netPreCacheDifference),
    ),
  );
  const costAfterCaching = Math.max(
    0,
    effectiveStartAfterDowngrade - cachingSavingsMonthly,
  );

  // Step 3: Batch pricing applied on post-cache cost for the batchable share.
  const batchShare = clampPercent(line.batchablePercent) / 100;
  const batchSavingsMonthly =
    recommendedModel.batchDiscount > 0
      ? Math.min(costAfterCaching, postCacheBatchOnRec.batchSavings)
      : 0;
  const costAfterBatch = Math.max(0, costAfterCaching - batchSavingsMonthly);

  // Step 4: Hybrid routing (only if user keeps a non-budget tier and a cheaper small model exists).
  const taskMeta = TASK_TYPE_META[line.taskType];
  const routerSmallModel = selectRouterSmallModel(line, recommendedModel, catalog);
  let assumedRoutingSplit = 0;
  let routingSavingsMonthly = 0;
  let routingRationale =
    "Routing skipped because you already allowed the cheapest qualifying tier (no double-counting).";

  if (routerSmallModel && costAfterBatch > 0) {
    const smallPostCacheBatch = calculatePostCacheBatchCost(
      routerSmallModel,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixPercent,
      line.batchablePercent,
    ).costAfterBatch;

    if (smallPostCacheBatch < costAfterBatch) {
      assumedRoutingSplit = taskMeta.assumedEasyShare;
      routingSavingsMonthly =
        assumedRoutingSplit * (costAfterBatch - smallPostCacheBatch);
      routingRationale = `${taskMeta.routingRationale} Routed slice uses ${routerSmallModel.name} at the same caching and batch ratios.`;
    } else {
      routingRationale = `${recommendedModel.name} is already cheaper than any alternative routing target.`;
    }
  } else if (line.qualityRequirement !== "cheapest_that_works") {
    routingRationale = `${recommendedModel.name} is already the lowest-cost model for this workload.`;
  }

  const optimisedSelfServeMonthlyCost = Math.max(
    0,
    costAfterBatch - routingSavingsMonthly,
  );

  // Step 5: Meterline committed capacity discount (flat 20% off post-optimization list bill).
  const committedCapacitySavingsMonthly =
    optimisedSelfServeMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const finalOptimisedMonthlyCost = Math.max(
    0,
    optimisedSelfServeMonthlyCost - committedCapacitySavingsMonthly,
  );

  const totalSavingsMonthly = Math.max(
    0,
    currentMonthlyCost - finalOptimisedMonthlyCost,
  );
  const totalSavingsAnnual = totalSavingsMonthly * 12;
  const savingsPercent =
    currentMonthlyCost > 0
      ? (totalSavingsMonthly / currentMonthlyCost) * 100
      : 0;

  const leverSteps: LeverStep[] = [
    {
      key: "downgrade",
      label: "Model downgrade",
      savingsMonthly: downgradeSavingsMonthly,
      costAfterStep: effectiveStartAfterDowngrade,
      applied: downgradeSavingsMonthly > 0.01,
      explanation:
        recommendedModel.id === currentModel.id
          ? `Kept ${currentModel.name} (already cheapest meeting "${QUALITY_REQUIREMENT_META[line.qualityRequirement].label}").`
          : `Switched from ${currentModel.name} to ${recommendedModel.name} before applying caching or batch math.`,
    },
    {
      key: "caching",
      label: "Prompt caching",
      savingsMonthly: cachingSavingsMonthly,
      costAfterStep: costAfterCaching,
      applied: cachingSavingsMonthly > 0.01,
      explanation: !recommendedModel.promptCaching.supported
        ? `${recommendedModel.name} has no published prompt caching discount.`
        : line.avgInputTokens * (clampPercent(line.repeatedPrefixPercent) / 100) <
            recommendedModel.promptCaching.minPrefixTokens
          ? `Repeated prefix (${Math.round(
              line.avgInputTokens * (clampPercent(line.repeatedPrefixPercent) / 100),
            )} tokens) is below ${recommendedModel.name}'s ${recommendedModel.promptCaching.minPrefixTokens}-token minimum.`
          : `Cached prefix on ${recommendedModel.name} assuming ${Math.round(
              recommendedModel.promptCaching.assumedHitRate * 100,
            )}% cache hits and write refresh fees.`,
    },
    {
      key: "batch",
      label: "Batch pricing",
      savingsMonthly: batchSavingsMonthly,
      costAfterStep: costAfterBatch,
      applied: batchSavingsMonthly > 0.01,
      explanation:
        recommendedModel.batchDiscount <= 0
          ? recommendedModel.batchNote
          : batchShare === 0
            ? "No traffic marked as able to wait up to 24 hours."
            : `${Math.round(batchShare * 100)}% of post-cache cost discounted by ${Math.round(
                recommendedModel.batchDiscount * 100,
              )}%.`,
    },
    {
      key: "routing",
      label: "Hybrid routing",
      savingsMonthly: routingSavingsMonthly,
      costAfterStep: optimisedSelfServeMonthlyCost,
      applied: routingSavingsMonthly > 0.01,
      explanation: routingRationale,
    },
    {
      key: "committed_capacity",
      label: "Meterline committed capacity (20%)",
      savingsMonthly: committedCapacitySavingsMonthly,
      costAfterStep: finalOptimisedMonthlyCost,
      applied: committedCapacitySavingsMonthly > 0.01,
      explanation:
        "Assumed flat 20% discount off list price on top of all self-serve optimizations.",
    },
  ];

  const totalSelfServeSavings =
    currentMonthlyCost - optimisedSelfServeMonthlyCost;

  return {
    line,
    currentModel,
    recommendedModel,
    routerSmallModel,
    assumedRoutingSplit,
    routingRationale,
    currentMonthlyCost,
    optimisedSelfServeMonthlyCost,
    finalOptimisedMonthlyCost,
    downgradeSavingsMonthly,
    cachingSavingsMonthly,
    batchSavingsMonthly,
    routingSavingsMonthly,
    committedCapacitySavingsMonthly,
    totalSavingsMonthly,
    totalSavingsAnnual,
    savingsPercent,
    summaryReason: buildSummaryReason(
      currentModel,
      recommendedModel,
      downgradeSavingsMonthly,
      cachingSavingsMonthly,
      batchSavingsMonthly,
      routingSavingsMonthly,
      totalSelfServeSavings,
      currentMonthlyCost,
    ),
    leverSteps,
    topThreeOptions: buildTopThreeOptions(
      line,
      currentModel,
      recommendedModel,
      currentMonthlyCost,
      catalog,
    ),
  };
}

export function classifySavingsBand(
  totalSavingsMonthly: number,
  currentMonthlyTotal: number,
): SavingsBand {
  if (totalSavingsMonthly >= HIGH_SAVINGS_THRESHOLD_MONTHLY) {
    return "high_value";
  }
  if (
    currentMonthlyTotal > 0 &&
    totalSavingsMonthly < HONEST_LOW_SAVINGS_THRESHOLD_MONTHLY
  ) {
    return "already_efficient";
  }
  return "moderate";
}

export function calculateWorkloadReport(
  lines: WorkloadLine[],
  catalog: ModelSpec[] = MODELS,
): WorkloadReport {
  const results = lines.map((line) => calculateWorkloadLine(line, catalog));

  const currentMonthlyTotal = results.reduce(
    (sum, r) => sum + r.currentMonthlyCost,
    0,
  );
  const optimisedSelfServeMonthlyTotal = results.reduce(
    (sum, r) => sum + r.optimisedSelfServeMonthlyCost,
    0,
  );
  const finalOptimisedMonthlyTotal = results.reduce(
    (sum, r) => sum + r.finalOptimisedMonthlyCost,
    0,
  );
  const totalDowngradeSavingsMonthly = results.reduce(
    (sum, r) => sum + r.downgradeSavingsMonthly,
    0,
  );
  const totalCachingSavingsMonthly = results.reduce(
    (sum, r) => sum + r.cachingSavingsMonthly,
    0,
  );
  const totalBatchSavingsMonthly = results.reduce(
    (sum, r) => sum + r.batchSavingsMonthly,
    0,
  );
  const totalRoutingSavingsMonthly = results.reduce(
    (sum, r) => sum + r.routingSavingsMonthly,
    0,
  );
  const totalCommittedCapacitySavingsMonthly = results.reduce(
    (sum, r) => sum + r.committedCapacitySavingsMonthly,
    0,
  );

  const totalSavingsMonthly = Math.max(
    0,
    currentMonthlyTotal - finalOptimisedMonthlyTotal,
  );
  const totalSavingsAnnual = totalSavingsMonthly * 12;
  const totalSavingsPercent =
    currentMonthlyTotal > 0
      ? (totalSavingsMonthly / currentMonthlyTotal) * 100
      : 0;

  return {
    lines: results,
    currentMonthlyTotal,
    optimisedSelfServeMonthlyTotal,
    finalOptimisedMonthlyTotal,
    totalDowngradeSavingsMonthly,
    totalCachingSavingsMonthly,
    totalBatchSavingsMonthly,
    totalRoutingSavingsMonthly,
    totalCommittedCapacitySavingsMonthly,
    totalSavingsMonthly,
    totalSavingsAnnual,
    totalSavingsPercent,
    savingsBand: classifySavingsBand(totalSavingsMonthly, currentMonthlyTotal),
    leverOrderExplanation: LEVER_ORDER_EXPLANATION,
    committedCapacityAssumedDiscount: METERLINE_COMMITTED_DISCOUNT,
  };
}
