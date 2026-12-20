"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CheckCircle2,
  Info,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { QUALITY_LABELS, TASK_TYPE_LABELS } from "@/lib/models";
import type { OptimizationReport } from "@/lib/types";

const SavingsChart = dynamic(
  () => import("./SavingsChart").then((m) => m.SavingsChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 w-full rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-xs text-slate-500">
        Loading chart...
      </div>
    ),
  },
);

interface ReportViewProps {
  report: OptimizationReport;
  isPublicView?: boolean;
  onRequestPriceAlert?: () => void;
}

const fmtMoney = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  });

const fmtInt = (value: number) => value.toLocaleString("en-US");

export function ReportView({
  report,
  isPublicView = false,
  onRequestPriceAlert,
}: ReportViewProps) {
  const { totals, lines, assumptions } = report;
  const isHighSavings = totals.totalSavings > 1000;
  const isAlreadyLean = totals.totalSavings < 50;
  const bookingUrl =
    process.env.NEXT_PUBLIC_METERLINE_BOOKING_URL?.trim() ||
    "https://cal.com/meterline/intro";

  return (
    <section
      aria-labelledby="savings-report-heading"
      className="space-y-6"
    >
      {/* Screenshot-worthy Headline Summary */}
      <div className="rounded-2xl bg-slate-900 text-white p-6 sm:p-8 shadow-lg border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Deterministic Cost Audit
            </span>
            <span className="text-xs text-slate-400">
              {lines.length} {lines.length === 1 ? "workload" : "workloads"} analyzed
            </span>
          </div>
          {isPublicView ? (
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs sm:text-sm px-3.5 py-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
            >
              Check your own stack
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <h2 id="savings-report-heading" className="sr-only">
          LLM Optimization Savings Report
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 p-4 sm:p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Current Monthly Spend
            </p>
            <p className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white tabular-nums">
              {fmtMoney(totals.baselineCost)}
              <span className="text-base font-normal text-slate-400">/mo</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              At published Dec 2026 list rates
            </p>
          </div>

          <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 p-4 sm:p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Optimized Monthly Spend
            </p>
            <p className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-emerald-300 tabular-nums">
              {fmtMoney(totals.finalCost)}
              <span className="text-base font-normal text-emerald-200/70">/mo</span>
            </p>
            <p className="mt-1 text-xs text-slate-300 tabular-nums">
              {totals.savingsPct.toFixed(1)}% reduction across 5 ordered levers
            </p>
          </div>

          <div className="rounded-xl bg-emerald-950/70 border border-emerald-500/40 p-4 sm:p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-300">
              Projected Annual Savings
            </p>
            <p className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-emerald-400 tabular-nums">
              {fmtMoney(totals.annualSavings)}
              <span className="text-base font-normal text-emerald-200/70">/yr</span>
            </p>
            <p className="mt-1 text-xs text-emerald-200 tabular-nums">
              {fmtMoney(totals.totalSavings)}/mo saved without quality loss
            </p>
          </div>
        </div>

        {/* High savings (> $1,000/mo) Meterline CTA */}
        {isHighSavings ? (
          <div className="mt-6 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-white flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                You qualify for Meterline Committed Capacity + Managed Routing
              </p>
              <p className="mt-1 text-xs sm:text-sm text-emerald-50">
                Lock in a flat 20% off provider list prices and automated easy/hard routing to capture{" "}
                <strong className="font-semibold">{fmtMoney(totals.annualSavings)}/yr</strong> with one unified gateway.
              </p>
            </div>
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-white text-slate-900 font-semibold text-sm px-4 py-2.5 shadow hover:bg-slate-100 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Book a 15-min Meterline call
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        ) : null}

        {/* Low savings (< $50/mo) honest state */}
        {isAlreadyLean ? (
          <div className="mt-6 rounded-xl bg-slate-800 border border-amber-400/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Your stack is already efficient (savings under $50/mo)
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">
                We will not invent artificial savings. Your current model choices and volumes are already near the cost floor—get alerted only if providers cut prices for your stack.
              </p>
            </div>
            {!isPublicView && onRequestPriceAlert ? (
              <button
                type="button"
                onClick={onRequestPriceAlert}
                className="shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm px-4 py-2.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                Tell me when prices drop
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Lever Chart & Non-Double-Counting Order */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Monthly Savings by Optimization Lever
              </h3>
              <p className="text-xs text-slate-600">
                Sequential waterfall — every dollar counted at most once
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2.5 py-1 tabular-nums">
              Total: {fmtMoney(totals.totalSavings)}/mo
            </span>
          </div>
          <SavingsChart totals={totals} />
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2 pt-4 border-t border-slate-100 text-center">
            {[
              { label: "Downgrade", val: totals.downgradeSavings },
              { label: "Caching", val: totals.cachingSavings },
              { label: "Batch", val: totals.batchSavings },
              { label: "Routing", val: totals.routingSavings },
              { label: "20% Commit", val: totals.commitSavings },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-slate-50 px-2 py-2">
                <p className="text-[11px] font-medium text-slate-600">{item.label}</p>
                <p className="text-sm font-bold text-slate-900 tabular-nums">
                  {fmtMoney(item.val)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Why Levers Run in This Order
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Multiplying discounts independently inflates savings. TokenTrim sequences levers strictly:
            </p>
            <ol className="mt-3 space-y-2 text-xs text-slate-700 leading-relaxed">
              {assumptions.leverOrder.map((step) => (
                <li key={step} className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2">
                  {step}
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-3 text-[11px] text-slate-500 flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" aria-hidden="true" />
            Caching savings on a replaced model are never credited; batch applies only to the non-cached share.
          </p>
        </div>
      </div>

      {/* Modeling Assumptions & Rationale */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900">
          Modeling Assumptions &amp; Why Each Number Was Chosen
        </h3>
        <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
            <dt className="font-semibold text-slate-900">90% Cache Hit Rate</dt>
            <dd className="mt-1 text-slate-600 leading-relaxed">
              Steady production traffic keeps repeated prefixes warm across 5–30 min TTLs (90% cache reads, 10% TTL refresh writes).
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
            <dt className="font-semibold text-slate-900">720 req/mo Threshold</dt>
            <dd className="mt-1 text-slate-600 leading-relaxed">
              720 req/mo equals ~1 req/hour. Below that, caches expire between calls, so hit rate scales down linearly.
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
            <dt className="font-semibold text-slate-900">35% / 65% Routing Split</dt>
            <dd className="mt-1 text-slate-600 leading-relaxed">
              For &ldquo;good enough&rdquo; workloads, 35% of real-time queries (boilerplate/lookups) route to a budget model; 65% stay on target (0% if frontier-only).
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
            <dt className="font-semibold text-slate-900">DeepSeek Off-Peak = Batch</dt>
            <dd className="mt-1 text-slate-600 leading-relaxed">
              DeepSeek lacks a 24h Batch SKU and instead discounts off-peak hours by 50%, which maps directly to the waitable-24h share.
            </dd>
          </div>
        </dl>
      </div>

      {/* Per-Line Breakdown & Top 3 Options */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Layers className="h-5 w-5 text-slate-700" aria-hidden="true" />
          Workload-by-Workload Recommendations
        </h3>

        {lines.map((line) => (
          <article
            key={line.lineId}
            className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm"
          >
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-bold text-slate-900">{line.label}</h4>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {TASK_TYPE_LABELS[line.taskType]}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {QUALITY_LABELS[line.qualityRequirement]}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {fmtInt(line.requestsPerMonth)} req/mo · {fmtInt(line.avgInputTokens)} in /{" "}
                  {fmtInt(line.avgOutputTokens)} out tokens · {line.repeatedPrefixPct}% cached prefix ·{" "}
                  {line.waitablePct}% waitable 24h
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-slate-500">Current -&gt; Optimized</p>
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {fmtMoney(line.levers.baselineCost)} -&gt;{" "}
                    <span className="text-emerald-700">{fmtMoney(line.levers.finalCost)}</span>/mo
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-right">
                  <p className="text-[11px] font-medium text-emerald-800">Saved</p>
                  <p className="text-sm font-bold text-emerald-700 tabular-nums">
                    {fmtMoney(line.totalSavings)}/mo ({line.savingsPct.toFixed(0)}%)
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Recommended Change: <span className="text-slate-900">{line.recommendedChangeSummary}</span>
              </p>
              <p className="mt-1 text-sm text-slate-700">{line.reason}</p>
            </div>

            {/* Top 3 Model Options */}
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                Top 3 Qualifying Model Options (with caching, batch, routing & commit)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {line.top3Options.map((opt, idx) => (
                  <div
                    key={opt.modelId}
                    className={`rounded-xl border p-3.5 ${
                      idx === 0
                        ? "border-emerald-300 bg-emerald-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          #{idx + 1} · {opt.providerName}
                        </p>
                        <p className="text-sm font-bold text-slate-900">{opt.modelName}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          opt.qualityTier === "frontier"
                            ? "bg-indigo-100 text-indigo-800"
                            : opt.qualityTier === "mid"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-slate-200 text-slate-800"
                        }`}
                      >
                        {opt.qualityTier}
                      </span>
                    </div>
                    <p className="mt-2 text-lg font-bold text-slate-900 tabular-nums">
                      {fmtMoney(opt.monthlyCostWithLevers)}
                      <span className="text-xs font-normal text-slate-500">/mo</span>
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      List: ${opt.listInputPer1M}/1M in · ${opt.listOutputPer1M}/1M out
                    </p>
                    <p className="mt-2 text-xs text-slate-700 leading-snug">{opt.tradeOff}</p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
