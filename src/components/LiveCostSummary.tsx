"use client";

import { ArrowRight, CheckCircle2, Info, ShieldCheck, TrendingDown } from "lucide-react";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { WorkloadReport } from "@/lib/types";

interface LiveCostSummaryProps {
  report: WorkloadReport;
}

export function LiveCostSummary({ report }: LiveCostSummaryProps) {
  const levers = [
    {
      label: "Model downgrade",
      value: report.totalDowngradeSavingsMonthly,
      barClass: "bg-emerald-600",
    },
    {
      label: "Prompt caching",
      value: report.totalCachingSavingsMonthly,
      barClass: "bg-teal-600",
    },
    {
      label: "Batch pricing",
      value: report.totalBatchSavingsMonthly,
      barClass: "bg-cyan-600",
    },
    {
      label: "Hybrid routing",
      value: report.totalRoutingSavingsMonthly,
      barClass: "bg-sky-600",
    },
    {
      label: "Meterline committed (20%)",
      value: report.totalCommittedCapacitySavingsMonthly,
      barClass: "bg-slate-800",
    },
  ];

  const maxLever = Math.max(1, ...levers.map((l) => l.value));

  return (
    <aside
      aria-label="Live cost breakdown summary"
      className="space-y-4 lg:sticky lg:top-6"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <TrendingDown className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            Deterministic Breakdown
          </span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-800">
            {formatPercent(report.totalSavingsPercent)} lower
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs text-slate-500">Current monthly</p>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {formatCurrency(report.currentMonthlyTotal)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Optimised monthly</p>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
              {formatCurrency(report.finalOptimisedMonthlyTotal)}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-slate-900 p-4 text-white">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
            Projected annual savings
          </p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums tracking-tight text-white">
            {formatCurrency(report.totalSavingsAnnual)}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {formatCurrency(report.totalSavingsMonthly)}/month saved across{" "}
            {report.lines.length}{" "}
            {report.lines.length === 1 ? "workload" : "workloads"}
          </p>
        </div>

        {/* Conditional guidance bands */}
        {report.savingsBand === "high_value" ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-950">
            <p className="font-semibold">
              Saving over $1,000/month — Meterline can capture more
            </p>
            <p className="mt-1 text-xs text-emerald-900/90">
              Includes an assumed flat 20% committed-capacity discount on top of
              self-serve optimizations. Lead capture & shareable report links land
              in Day 4.
            </p>
          </div>
        ) : null}

        {report.savingsBand === "already_efficient" ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-slate-900">
                Your stack is already well optimized
              </p>
              <p className="mt-0.5">
                Projected savings are under $50/month, so we won&apos;t invent
                numbers. Price-drop alerts for your stack will be added with
                lead capture.
              </p>
            </div>
          </div>
        ) : null}

        {/* Ordered lever breakdown */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Savings by lever (no double-counting)
            </h2>
          </div>
          <ul className="space-y-2.5">
            {levers.map((lever) => {
              const width =
                lever.value > 0
                  ? Math.max(4, Math.round((lever.value / maxLever) * 100))
                  : 0;
              return (
                <li key={lever.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {lever.label}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrency(lever.value)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${lever.barClass}`}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Per-line recommendations */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Per-line changes
          </h2>
          <div className="space-y-2.5">
            {report.lines.map((item) => (
              <div
                key={item.line.id}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900">
                    {item.line.label || "Untitled workload"}
                  </p>
                  <span className="font-mono text-xs font-semibold tabular-nums text-emerald-700">
                    −{formatCurrency(item.totalSavingsMonthly)}/mo
                  </span>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-600">
                  <span>{item.currentModel.name}</span>
                  <ArrowRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span className="font-medium text-slate-900">
                    {item.recommendedModel.name}
                  </span>
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  {item.summaryReason}
                </p>
              </div>
            ))}
          </div>
        </div>

        <details className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <summary className="flex cursor-pointer items-center gap-1.5 font-medium text-slate-800">
            <Info className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Order levers are applied (zero double-counting)
          </summary>
          <ol className="mt-2 space-y-1.5 pl-1 text-[11px] leading-relaxed text-slate-600">
            {report.leverOrderExplanation.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </details>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
          aria-hidden="true"
        />
        <p>
          100% deterministic math using official pricing pages checked{" "}
          <span className="font-mono font-medium text-slate-800">2026-12-20</span>.
          No login required; your inputs persist locally in your browser.
        </p>
      </div>
    </aside>
  );
}
