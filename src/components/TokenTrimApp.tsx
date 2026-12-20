"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, RotateCcw, Sparkles } from "lucide-react";
import { calculateWorkloadReport } from "@/lib/cost-engine";
import {
  DEFAULT_WORKLOAD_LINES,
  EFFICIENT_PRESET_LINES,
  createEmptyWorkloadLine,
} from "@/lib/presets";
import type { WorkloadLine } from "@/lib/types";
import { LiveCostSummary } from "./LiveCostSummary";
import { WorkloadLineCard } from "./WorkloadLineCard";

const STORAGE_KEY = "tokentrim_workload_lines_v1";

function isValidWorkloadArray(data: unknown): data is WorkloadLine[] {
  if (!Array.isArray(data) || data.length === 0) return false;
  return data.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      typeof item.id === "string" &&
      typeof item.modelId === "string" &&
      typeof item.provider === "string" &&
      typeof item.requestsPerMonth === "number",
  );
}

export function TokenTrimApp() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_WORKLOAD_LINES);
  const [hydrated, setHydrated] = useState(false);

  // Restore saved workload state from localStorage across page reloads.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isValidWorkloadArray(parsed)) {
          setLines(parsed);
        }
      }
    } catch {
      // Ignore corrupt storage and keep default example workload.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage quota errors in restricted browsing modes.
    }
  }, [lines, hydrated]);

  const report = useMemo(() => calculateWorkloadReport(lines), [lines]);

  function handleUpdateLine(updated: WorkloadLine) {
    setLines((prev) =>
      prev.map((line) => (line.id === updated.id ? updated : line)),
    );
  }

  function handleRemoveLine(id: string) {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  }

  function handleAddLine() {
    setLines((prev) => [...prev, createEmptyWorkloadLine(prev.length + 1)]);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 font-mono text-sm font-bold text-emerald-400"
            >
              T
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                TokenTrim
              </span>
              <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                by Meterline
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLines(DEFAULT_WORKLOAD_LINES)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              Example stack
            </button>
            <button
              type="button"
              onClick={() => setLines(EFFICIENT_PRESET_LINES)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              Lean stack
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-8 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Stop overpaying for frontier LLM tokens.
          </h1>
          <p className="mt-2.5 text-base text-slate-600">
            Compare 18 models across 6 providers using deterministic math for
            downgrades, prompt caching, batching, routing, and committed capacity.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs text-slate-600">
              <Sparkles
                className="h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-slate-800">
                  Day 1 milestone:
                </strong>{" "}
                Deterministic cost engine &amp; persistent workload builder are
                live. Plain-English AI intake ships on Day 2.
              </span>
            </div>

            {lines.map((line, index) => (
              <WorkloadLineCard
                key={line.id}
                line={line}
                index={index}
                canRemove={lines.length > 1}
                onChange={handleUpdateLine}
                onRemove={handleRemoveLine}
              />
            ))}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add workload line
              </button>
              <button
                type="button"
                onClick={() => setLines(DEFAULT_WORKLOAD_LINES)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset defaults
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <LiveCostSummary report={report} />
          </div>
        </div>
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            TokenTrim by Meterline (fictional company created for the Round 1
            engineering assignment).
          </p>
          <p>All prices verified 2026-12-20 — see PRICING_SOURCES.md.</p>
        </div>
      </footer>
    </div>
  );
}
