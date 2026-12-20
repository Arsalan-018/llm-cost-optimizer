export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together";

export type ModelSizeClass = "flagship" | "mid-tier" | "smallest";

export type QualityTier = "frontier" | "strong" | "budget";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export interface PromptCachingSpec {
  supported: boolean;
  /** Cost per 1M cached prefix tokens read (hit). */
  readPricePer1M: number;
  /** Cost per 1M prefix tokens written (miss / warm). */
  writePricePer1M: number;
  /** Minimum repeated prefix length in tokens before provider caching applies. */
  minPrefixTokens: number;
  /** Conservative steady-state hit rate (accounts for TTL expiry and cold starts). */
  assumedHitRate: number;
  /** Short human-readable note explaining the provider's caching rule. */
  note: string;
}

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  apiModelId: string;
  sizeClass: ModelSizeClass;
  /** Standard list input price in USD per 1M tokens. */
  inputPricePer1M: number;
  /** Standard list output price in USD per 1M tokens. */
  outputPricePer1M: number;
  contextWindowTokens: number;
  promptCaching: PromptCachingSpec;
  /** Fractional discount for async <=24h Batch API (e.g., 0.50 = 50% off). */
  batchDiscount: number;
  batchNote: string;
  /** Per-task quality tier backed by benchmarks in MODEL_TIERS.md. */
  taskTiers: Record<TaskType, QualityTier>;
  /** Short trade-off summary for comparison tables. */
  tradeOff: string;
  /** Official pricing page URL verified on pricingCheckedAt. */
  pricingUrl: string;
  /** ISO date YYYY-MM-DD when pricing was verified. */
  pricingCheckedAt: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Share of input tokens that are a repeated prefix (0 to 100%). */
  repeatedPrefixPercent: number;
  /** Share of requests that can wait up to 24 hours (0 to 100%). */
  batchablePercent: number;
}

export interface LeverStep {
  key:
    | "downgrade"
    | "caching"
    | "batch"
    | "routing"
    | "committed_capacity";
  label: string;
  savingsMonthly: number;
  costAfterStep: number;
  applied: boolean;
  explanation: string;
}

export interface ModelOptionComparison {
  model: ModelSpec;
  qualityTier: QualityTier;
  /** Estimated monthly cost with caching + batch applied (before routing / Meterline discount). */
  estimatedMonthlyCost: number;
  /** Savings vs current model baseline (before routing / Meterline discount). */
  savingsVsCurrentMonthly: number;
  meetsRequirement: boolean;
  isCurrent: boolean;
  isRecommended: boolean;
  tradeOff: string;
}

export interface WorkloadLineResult {
  line: WorkloadLine;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  routerSmallModel: ModelSpec | null;
  assumedRoutingSplit: number;
  routingRationale: string;
  currentMonthlyCost: number;
  /** Cost after downgrade, caching, batch, and routing (before Meterline 20% committed capacity). */
  optimisedSelfServeMonthlyCost: number;
  /** Cost after Meterline flat 20% committed-capacity discount on top of self-serve levers. */
  finalOptimisedMonthlyCost: number;
  downgradeSavingsMonthly: number;
  cachingSavingsMonthly: number;
  batchSavingsMonthly: number;
  routingSavingsMonthly: number;
  committedCapacitySavingsMonthly: number;
  totalSavingsMonthly: number;
  totalSavingsAnnual: number;
  savingsPercent: number;
  summaryReason: string;
  leverSteps: LeverStep[];
  topThreeOptions: ModelOptionComparison[];
}

export type SavingsBand = "high_value" | "moderate" | "already_efficient";

export interface WorkloadReport {
  lines: WorkloadLineResult[];
  currentMonthlyTotal: number;
  optimisedSelfServeMonthlyTotal: number;
  finalOptimisedMonthlyTotal: number;
  totalDowngradeSavingsMonthly: number;
  totalCachingSavingsMonthly: number;
  totalBatchSavingsMonthly: number;
  totalRoutingSavingsMonthly: number;
  totalCommittedCapacitySavingsMonthly: number;
  totalSavingsMonthly: number;
  totalSavingsAnnual: number;
  totalSavingsPercent: number;
  savingsBand: SavingsBand;
  /** Explicit ordered explanation of how levers compose without double-counting. */
  leverOrderExplanation: string[];
  committedCapacityAssumedDiscount: number;
}
