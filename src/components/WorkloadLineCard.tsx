"use client";

import { Trash2 } from "lucide-react";
import {
  PROVIDER_META,
  QUALITY_REQUIREMENT_META,
  TASK_TYPE_META,
  getModelsByProvider,
} from "@/lib/models";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";

interface WorkloadLineCardProps {
  line: WorkloadLine;
  index: number;
  canRemove: boolean;
  onChange: (updated: WorkloadLine) => void;
  onRemove: (id: string) => void;
}

const PROVIDER_IDS = Object.keys(PROVIDER_META) as ProviderId[];
const TASK_IDS = Object.keys(TASK_TYPE_META) as TaskType[];
const QUALITY_IDS = Object.keys(QUALITY_REQUIREMENT_META) as QualityRequirement[];

export function WorkloadLineCard({
  line,
  index,
  canRemove,
  onChange,
  onRemove,
}: WorkloadLineCardProps) {
  const availableModels = getModelsByProvider(line.provider);

  function handleProviderChange(provider: ProviderId) {
    const models = getModelsByProvider(provider);
    const firstModel = models[0];
    onChange({
      ...line,
      provider,
      modelId: firstModel ? firstModel.id : line.modelId,
    });
  }

  function parseNumber(raw: string): number {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  }

  const labelId = `${line.id}-label`;
  const providerId = `${line.id}-provider`;
  const modelId = `${line.id}-model`;
  const taskId = `${line.id}-task`;
  const qualityId = `${line.id}-quality`;
  const reqId = `${line.id}-requests`;
  const inTokId = `${line.id}-input-tokens`;
  const outTokId = `${line.id}-output-tokens`;
  const prefixId = `${line.id}-prefix`;
  const batchId = `${line.id}-batch`;

  return (
    <section
      aria-label={`Workload line ${index + 1}: ${line.label || "Untitled"}`}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-slate-300"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex-1">
          <label
            htmlFor={labelId}
            className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500"
          >
            Workload {index + 1}
          </label>
          <input
            id={labelId}
            type="text"
            value={line.label}
            onChange={(e) => onChange({ ...line, label: e.target.value })}
            placeholder="e.g., Customer support bot"
            className="w-full rounded-lg border border-transparent bg-slate-50 px-2.5 py-1.5 text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
        {canRemove ? (
          <button
            type="button"
            onClick={() => onRemove(line.id)}
            aria-label={`Remove ${line.label || `workload line ${index + 1}`}`}
            className="mt-5 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={providerId}
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Provider
          </label>
          <select
            id={providerId}
            value={line.provider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {PROVIDER_IDS.map((pid) => (
              <option key={pid} value={pid}>
                {PROVIDER_META[pid].name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={modelId}
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Current model
          </label>
          <select
            id={modelId}
            value={line.modelId}
            onChange={(e) => onChange({ ...line, modelId: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {availableModels.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} (${model.inputPricePer1M} / ${model.outputPricePer1M} per 1M)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={taskId}
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Task type
          </label>
          <select
            id={taskId}
            value={line.taskType}
            onChange={(e) =>
              onChange({ ...line, taskType: e.target.value as TaskType })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {TASK_IDS.map((tid) => (
              <option key={tid} value={tid}>
                {TASK_TYPE_META[tid].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={qualityId}
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Quality requirement
          </label>
          <select
            id={qualityId}
            value={line.qualityRequirement}
            onChange={(e) =>
              onChange({
                ...line,
                qualityRequirement: e.target.value as QualityRequirement,
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {QUALITY_IDS.map((qid) => (
              <option key={qid} value={qid}>
                {QUALITY_REQUIREMENT_META[qid].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={reqId}
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Requests / month
          </label>
          <input
            id={reqId}
            type="number"
            min={0}
            step={1000}
            value={line.requestsPerMonth}
            onChange={(e) =>
              onChange({ ...line, requestsPerMonth: parseNumber(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label
            htmlFor={inTokId}
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Avg input tokens
          </label>
          <input
            id={inTokId}
            type="number"
            min={0}
            step={100}
            value={line.avgInputTokens}
            onChange={(e) =>
              onChange({ ...line, avgInputTokens: parseNumber(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label
            htmlFor={outTokId}
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Avg output tokens
          </label>
          <input
            id={outTokId}
            type="number"
            min={0}
            step={50}
            value={line.avgOutputTokens}
            onChange={(e) =>
              onChange({ ...line, avgOutputTokens: parseNumber(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg bg-slate-50 p-3.5 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={prefixId} className="text-xs font-medium text-slate-700">
              Repeated input prefix
            </label>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
              {line.repeatedPrefixPercent}%
            </span>
          </div>
          <input
            id={prefixId}
            type="range"
            min={0}
            max={95}
            step={5}
            value={line.repeatedPrefixPercent}
            onChange={(e) =>
              onChange({
                ...line,
                repeatedPrefixPercent: Number(e.target.value),
              })
            }
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-700"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            System prompt or shared context eligible for caching
          </p>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={batchId} className="text-xs font-medium text-slate-700">
              Can wait up to 24 hours
            </label>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
              {line.batchablePercent}%
            </span>
          </div>
          <input
            id={batchId}
            type="range"
            min={0}
            max={100}
            step={5}
            value={line.batchablePercent}
            onChange={(e) =>
              onChange({
                ...line,
                batchablePercent: Number(e.target.value),
              })
            }
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-700"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Async traffic eligible for batch API discounts
          </p>
        </div>
      </div>
    </section>
  );
}
