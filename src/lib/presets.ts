import type { WorkloadLine } from "./types";

export const DEFAULT_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: "line-support-bot",
    label: "Customer support bot",
    provider: "openai",
    modelId: "openai-gpt-6-2-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_400,
    avgOutputTokens: 450,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercent: 60,
    batchablePercent: 0,
  },
  {
    id: "line-ticket-tagger",
    label: "Nightly ticket tagging",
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

export const EFFICIENT_PRESET_LINES: WorkloadLine[] = [
  {
    id: "line-efficient-tagger",
    label: "Lean classification job",
    provider: "together",
    modelId: "together-llama-3-2-3b",
    requestsPerMonth: 150_000,
    avgInputTokens: 500,
    avgOutputTokens: 40,
    taskType: "classification",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPercent: 0,
    batchablePercent: 100,
  },
];

export function createEmptyWorkloadLine(index: number): WorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    label: `Workload line ${index}`,
    provider: "openai",
    modelId: "openai-gpt-6-2-sol",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercent: 30,
    batchablePercent: 0,
  };
}
