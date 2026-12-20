import { describe, expect, it } from "vitest";
import {
  METERLINE_COMMITTED_DISCOUNT,
  calculateBaseMonthlyCost,
  calculatePromptCachingSavings,
  calculateWorkloadLine,
  calculateWorkloadReport,
  classifySavingsBand,
} from "@/lib/cost-engine";
import { MODELS, getModelById } from "@/lib/models";
import type { ProviderId, WorkloadLine } from "@/lib/types";

describe("Model catalog completeness", () => {
  it("supports all 6 required providers with flagship, mid-tier, and smallest models", () => {
    const requiredProviders: ProviderId[] = [
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "together",
    ];

    for (const provider of requiredProviders) {
      const providerModels = MODELS.filter((m) => m.provider === provider);
      expect(providerModels.length).toBeGreaterThanOrEqual(3);
      expect(providerModels.some((m) => m.sizeClass === "flagship")).toBe(true);
      expect(providerModels.some((m) => m.sizeClass === "mid-tier")).toBe(true);
      expect(providerModels.some((m) => m.sizeClass === "smallest")).toBe(true);
    }
  });

  it("includes official pricing URL and ISO check date on every model", () => {
    for (const model of MODELS) {
      expect(model.pricingUrl).toMatch(/^https:\/\//);
      expect(model.pricingCheckedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("Deterministic cost engine math", () => {
  it("calculates exact baseline monthly spend from published per-1M rates", () => {
    const opus = getModelById("anthropic-claude-opus-5-5");
    expect(opus).toBeDefined();

    // 100,000 reqs * (2,000 in * $4/1M + 500 out * $20/1M)
    // Input: 200M * $4 = $800; Output: 50M * $20 = $1,000; Total = $1,800
    const cost = calculateBaseMonthlyCost(opus!, 100_000, 2_000, 500);
    expect(cost).toBeCloseTo(1800, 6);
  });

  it("applies prompt caching only when repeated prefix meets provider minimum tokens", () => {
    const astra = getModelById("openai-gpt-6-2-astra")!;
    // 1,000 input * 50% = 500 tokens < 1,024 minimum -> $0 savings
    const belowMin = calculatePromptCachingSavings(astra, 50_000, 1_000, 50);
    expect(belowMin).toBe(0);

    // 4,000 input * 50% = 2,000 tokens >= 1,024 minimum -> positive savings
    // Effective rate = 0.9 * 0.40 + 0.1 * 8.00 = $1.16/1M
    // Saving per 1M = 8.00 - 1.16 = $6.84
    // 10,000 reqs * 2,000 cached tokens = 20M tokens -> $136.80
    const aboveMin = calculatePromptCachingSavings(astra, 10_000, 4_000, 50);
    expect(aboveMin).toBeCloseTo(136.8, 4);
  });

  it("never double-counts levers: individual lever savings reconcile exactly to total savings", () => {
    const lines: WorkloadLine[] = [
      {
        id: "support",
        label: "Support bot",
        provider: "openai",
        modelId: "openai-gpt-6-2-astra",
        requestsPerMonth: 40_000,
        avgInputTokens: 2_400,
        avgOutputTokens: 450,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPercent: 60,
        batchablePercent: 30,
      },
      {
        id: "tagger",
        label: "Ticket tagger",
        provider: "anthropic",
        modelId: "anthropic-claude-opus-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 900,
        avgOutputTokens: 80,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPercent: 40,
        batchablePercent: 100,
      },
    ];

    const report = calculateWorkloadReport(lines);

    for (const lineResult of report.lines) {
      const sumOfLevers =
        lineResult.downgradeSavingsMonthly +
        lineResult.cachingSavingsMonthly +
        lineResult.batchSavingsMonthly +
        lineResult.routingSavingsMonthly +
        lineResult.committedCapacitySavingsMonthly;

      expect(sumOfLevers).toBeCloseTo(
        lineResult.currentMonthlyCost - lineResult.finalOptimisedMonthlyCost,
        6,
      );
      expect(lineResult.finalOptimisedMonthlyCost).toBeGreaterThanOrEqual(0);
    }

    const totalLeverSum =
      report.totalDowngradeSavingsMonthly +
      report.totalCachingSavingsMonthly +
      report.totalBatchSavingsMonthly +
      report.totalRoutingSavingsMonthly +
      report.totalCommittedCapacitySavingsMonthly;

    expect(totalLeverSum).toBeCloseTo(report.totalSavingsMonthly, 6);
    expect(report.totalSavingsAnnual).toBeCloseTo(report.totalSavingsMonthly * 12, 6);
  });

  it("skips prompt caching on recommended replacement models that lack caching support", () => {
    const line: WorkloadLine = {
      id: "llama-swap",
      label: "Bulk tagging",
      provider: "openai",
      modelId: "openai-gpt-6-2-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPercent: 0,
      batchablePercent: 100,
    };

    const result = calculateWorkloadLine(line);
    // With no repeated prefix, Llama 3.2 3B ($0.06/$0.06) beats cached options.
    // Even if caching were later turned on, Llama lacks caching support so savings stay $0.
    expect(result.recommendedModel.id).toBe("together-llama-3-2-3b");
    expect(result.cachingSavingsMonthly).toBe(0);
    expect(result.routingSavingsMonthly).toBe(0);
  });

  it("picks a slightly higher list-price model when its prompt caching makes net cost cheaper (without double-counting)", () => {
    const line: WorkloadLine = {
      id: "cached-swap",
      label: "Long-prefix tagging",
      provider: "openai",
      modelId: "openai-gpt-6-2-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPercent: 80,
      batchablePercent: 100,
    };

    const result = calculateWorkloadLine(line);
    // Because 80% of input is repeated (>1,024 tokens), caching makes a higher list-price
    // model cheaper net than uncached Llama 3.2 3B — and levers still reconcile exactly.
    expect(result.recommendedModel.id).toBe("openai-gpt-6-luna");
    expect(result.cachingSavingsMonthly).toBeGreaterThan(0);

    const sumOfLevers =
      result.downgradeSavingsMonthly +
      result.cachingSavingsMonthly +
      result.batchSavingsMonthly +
      result.routingSavingsMonthly +
      result.committedCapacitySavingsMonthly;
    expect(sumOfLevers).toBeCloseTo(
      result.currentMonthlyCost - result.finalOptimisedMonthlyCost,
      6,
    );
    // Must credit GPT-6 Luna's caching savings (~$1.30/mo), NEVER GPT-6.2 Astra's (~$1,094/mo)!
    expect(result.cachingSavingsMonthly).toBeLessThan(20);
  });

  it("applies Meterline's flat 20% committed capacity discount only on post-optimization spend", () => {
    const line: WorkloadLine = {
      id: "frontier-chat",
      label: "Frontier assistant",
      provider: "anthropic",
      modelId: "anthropic-claude-opus-5-5",
      requestsPerMonth: 25_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixPercent: 50,
      batchablePercent: 20,
    };

    const result = calculateWorkloadLine(line);
    expect(result.committedCapacitySavingsMonthly).toBeCloseTo(
      result.optimisedSelfServeMonthlyCost * METERLINE_COMMITTED_DISCOUNT,
      6,
    );
    expect(result.finalOptimisedMonthlyCost).toBeCloseTo(
      result.optimisedSelfServeMonthlyCost * (1 - METERLINE_COMMITTED_DISCOUNT),
      6,
    );
  });

  it("skips batch discount on DeepSeek models where no separate Batch API exists", () => {
    const line: WorkloadLine = {
      id: "deepseek-only",
      label: "DeepSeek frontier reasoning",
      provider: "deepseek",
      modelId: "deepseek-v4-pro",
      requestsPerMonth: 10_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 1_000,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixPercent: 50,
      batchablePercent: 100,
    };

    const result = calculateWorkloadLine(line);
    // DeepSeek V4 Pro is the cheapest frontier code_generation model in our catalog.
    expect(result.recommendedModel.id).toBe("deepseek-v4-pro");
    expect(result.batchSavingsMonthly).toBe(0);
  });

  it("classifies high-value (>$1,000/mo) and already-efficient (<$50/mo) savings bands honestly", () => {
    expect(classifySavingsBand(1_250, 2_000)).toBe("high_value");
    expect(classifySavingsBand(320, 800)).toBe("moderate");
    expect(classifySavingsBand(12, 40)).toBe("already_efficient");
    expect(classifySavingsBand(0, 0)).toBe("moderate");
  });

  it("handles zero or negative/NaN numeric inputs gracefully without producing negative costs", () => {
    const line: WorkloadLine = {
      id: "edge",
      label: "Edge case",
      provider: "google",
      modelId: "google-gemini-helium",
      requestsPerMonth: -500,
      avgInputTokens: Number.NaN,
      avgOutputTokens: 0,
      taskType: "rag_qa",
      qualityRequirement: "good_enough",
      repeatedPrefixPercent: 250,
      batchablePercent: -20,
    };

    const result = calculateWorkloadLine(line);
    expect(result.currentMonthlyCost).toBe(0);
    expect(result.finalOptimisedMonthlyCost).toBe(0);
    expect(result.totalSavingsMonthly).toBe(0);
    expect(Number.isFinite(result.savingsPercent)).toBe(true);
  });
});
