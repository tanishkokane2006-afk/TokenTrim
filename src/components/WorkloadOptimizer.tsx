"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Calculator,
  CopyPlus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  MODELS,
  PROVIDER_LABELS,
  QUALITY_LABELS,
  TASK_TYPE_LABELS,
  getModelsByProvider,
} from "@/lib/models";
import type {
  ExtractedWorkloadLine,
  InferredField,
  OptimizationReport,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";

const ReportView = dynamic(
  () => import("./ReportView").then((m) => m.ReportView),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-600">
        Rendering savings report...
      </div>
    ),
  },
);

const LeadCaptureForm = dynamic(
  () => import("./LeadCaptureForm").then((m) => m.LeadCaptureForm),
  { ssr: false },
);

const STORAGE_KEY = "tokentrim_workloads_v1";
const MAX_INTAKE_CHARS = 1000;

const DEFAULT_WORKLOADS: WorkloadLine[] = [
  {
    id: "line-1",
    label: "Customer support chatbot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 450,
    taskType: "chat",
    qualityRequirement: "balanced",
    repeatedPrefixPct: 60,
    waitablePct: 0,
  },
];

const PRESETS: Record<string, { name: string; lines: WorkloadLine[] }> = {
  support_and_tagging: {
    name: "Support Bot + Nightly Tagging",
    lines: [
      ...DEFAULT_WORKLOADS,
      {
        id: "line-2",
        label: "Nightly ticket tagging",
        provider: "anthropic",
        modelId: "claude-fable-5-2",
        requestsPerMonth: 200_000,
        avgInputTokens: 700,
        avgOutputTokens: 45,
        taskType: "classification",
        qualityRequirement: "cheapest",
        repeatedPrefixPct: 40,
        waitablePct: 100,
      },
    ],
  },
  coding_agent: {
    name: "AI Coding & PR Review",
    lines: [
      {
        id: "code-1",
        label: "IDE code generation",
        provider: "anthropic",
        modelId: "claude-fable-5-2",
        requestsPerMonth: 60_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 800,
        taskType: "code_generation",
        qualityRequirement: "frontier",
        repeatedPrefixPct: 50,
        waitablePct: 0,
      },
      {
        id: "code-2",
        label: "Nightly PR summary",
        provider: "openai",
        modelId: "gpt-6.2-sol",
        requestsPerMonth: 15_000,
        avgInputTokens: 6_000,
        avgOutputTokens: 400,
        taskType: "summarisation",
        qualityRequirement: "balanced",
        repeatedPrefixPct: 20,
        waitablePct: 100,
      },
    ],
  },
  already_lean: {
    name: "Lean Stack (<$50 savings)",
    lines: [
      {
        id: "lean-1",
        label: "Lightweight classifier",
        provider: "together",
        modelId: "llama-3.2-3b-turbo",
        requestsPerMonth: 25_000,
        avgInputTokens: 500,
        avgOutputTokens: 40,
        taskType: "classification",
        qualityRequirement: "cheapest",
        repeatedPrefixPct: 0,
        waitablePct: 0,
      },
    ],
  },
};

function makeEmptyLine(index: number): WorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    label: `Workload ${index}`,
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "balanced",
    repeatedPrefixPct: 25,
    waitablePct: 0,
  };
}

function InferredTag({
  field,
  inferred,
}: {
  field: InferredField;
  inferred?: InferredField[];
}) {
  if (!inferred?.includes(field)) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
      Inferred
    </span>
  );
}

export function WorkloadOptimizer() {
  const [workloads, setWorkloads] = useState<WorkloadLine[]>(DEFAULT_WORKLOADS);
  const hydratedRef = useRef(false);

  // Plain-English intake state
  const [plainEnglish, setPlainEnglish] = useState(
    "We run a support bot on GPT-4-class models, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.",
  );
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeFallbackMsg, setIntakeFallbackMsg] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState<boolean>(true);

  // Extracted review staging (shown BEFORE cost calc)
  const [stagedLines, setStagedLines] = useState<ExtractedWorkloadLine[] | null>(null);
  const [stagedSummary, setStagedSummary] = useState<string | null>(null);

  // Calculated report state
  const [report, setReport] = useState<OptimizationReport | null>(null);
  const [priceAlertFocusTick, setPriceAlertFocusTick] = useState(0);

  // Load persisted workloads from localStorage safely
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkloadLine[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setWorkloads(parsed);
        }
      }
    } catch {
      // Ignore storage failures (private browsing / disabled storage)
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  // Persist workloads to localStorage safely
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      // Ignore quota or disabled localStorage errors
    }
  }, [workloads]);

  // Defer non-critical health check until browser is idle or after initial paint
  useEffect(() => {
    let active = true;
    const runCheck = () => {
      fetch("/api/health")
        .then((res) => res.json())
        .then((data: { aiAvailable?: boolean; aiDisabledByEnv?: boolean; capReached?: boolean }) => {
          if (!active) return;
          const available = Boolean(data.aiAvailable);
          if (!available) {
            setAiAvailable(false);
          }
          if (data.aiDisabledByEnv) {
            setIntakeFallbackMsg(
              "AI intake is turned off (AI_ENABLED=false). Use the manual workload builder below — all calculations are 100% deterministic.",
            );
          } else if (data.capReached) {
            setIntakeFallbackMsg(
              "Today's $2/day AI intake safety cap has been reached. Please enter or edit your workloads manually below.",
            );
          }
        })
        .catch(() => {
          if (active) setAiAvailable(false);
        });
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const idleId = win.requestIdleCallback(runCheck, { timeout: 3000 });
      return () => {
        active = false;
        win.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(runCheck, 2000);
    return () => {
      active = false;
      window.clearTimeout(timerId);
    };
  }, []);

  const validForCalc = useMemo(
    () =>
      workloads.length > 0 &&
      workloads.every(
        (w) =>
          w.label.trim().length > 0 &&
          w.requestsPerMonth >= 1 &&
          w.avgInputTokens >= 1 &&
          w.avgOutputTokens >= 0,
      ),
    [workloads],
  );

  async function handleExtractFromEnglish(e: React.FormEvent) {
    e.preventDefault();
    setIntakeFallbackMsg(null);
    setIntakeLoading(true);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainEnglish }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        code?: string;
        extracted?: {
          lines: ExtractedWorkloadLine[];
          overallSummary?: string;
        };
      };

      if (!res.ok || !data.ok || !data.extracted) {
        setIntakeFallbackMsg(
          data.error ??
            "AI intake could not parse your text. Please review or edit the manual workload lines below.",
        );
        if (data.code === "DAILY_CAP_REACHED" || data.code === "AI_DISABLED") {
          setAiAvailable(false);
        }
        return;
      }

      setStagedLines(data.extracted.lines);
      setStagedSummary(data.extracted.overallSummary ?? null);
    } catch {
      setIntakeFallbackMsg(
        "Network error calling AI intake. You can edit the manual workload lines directly below.",
      );
    } finally {
      setIntakeLoading(false);
    }
  }

  function updateLine(index: number, patch: Partial<WorkloadLine>) {
    setWorkloads((prev) =>
      prev.map((line, i) => {
        if (i !== index) return line;
        const next = { ...line, ...patch };
        if (patch.provider && patch.provider !== line.provider) {
          const providerModels = getModelsByProvider(patch.provider);
          if (providerModels[0]) {
            next.modelId = providerModels[0].id;
          }
        }
        return next;
      }),
    );
  }

  function updateStagedLine(index: number, patch: Partial<ExtractedWorkloadLine>) {
    setStagedLines((prev) => {
      if (!prev) return prev;
      return prev.map((line, i) => {
        if (i !== index) return line;
        const next = { ...line, ...patch };
        if (patch.provider && patch.provider !== line.provider) {
          const providerModels = getModelsByProvider(patch.provider);
          if (providerModels[0]) {
            next.modelId = providerModels[0].id;
          }
        }
        return next;
      });
    });
  }

  async function applyStagedAndCalculate() {
    if (!stagedLines || stagedLines.length === 0) return;
    const cleaned: WorkloadLine[] = stagedLines.map((line) => ({
      id: line.id,
      label: line.label,
      provider: line.provider,
      modelId: line.modelId,
      requestsPerMonth: line.requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixPct: line.repeatedPrefixPct,
      waitablePct: line.waitablePct,
    }));
    setWorkloads(cleaned);
    setStagedLines(null);
    setStagedSummary(null);
    const { optimizeWorkloads } = await import("@/lib/cost-engine");
    const computed = optimizeWorkloads(cleaned);
    setReport(computed);
    setTimeout(() => {
      document.getElementById("results-anchor")?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }

  async function handleCalculate() {
    if (!validForCalc) return;
    const { optimizeWorkloads } = await import("@/lib/cost-engine");
    const computed = optimizeWorkloads(workloads);
    setReport(computed);
    setTimeout(() => {
      document.getElementById("results-anchor")?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }

  function addLine() {
    setWorkloads((prev) => [...prev, makeEmptyLine(prev.length + 1)]);
  }

  function duplicateLine(index: number) {
    setWorkloads((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const copy: WorkloadLine = {
        ...target,
        id: `line-${Date.now()}-copy`,
        label: `${target.label} (copy)`,
      };
      return [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)];
    });
  }

  function removeLine(index: number) {
    setWorkloads((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }

  async function applyPreset(presetKey: string) {
    const preset = PRESETS[presetKey];
    if (!preset) return;
    setWorkloads(preset.lines);
    setStagedLines(null);
    const { optimizeWorkloads } = await import("@/lib/cost-engine");
    const computed = optimizeWorkloads(preset.lines);
    setReport(computed);
  }

  return (
    <div className="space-y-8">
      {/* 1. Plain-English Intake Card */}
      <section
        aria-labelledby="intake-heading"
        className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2
              id="intake-heading"
              className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2"
            >
              <Wand2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Describe your AI stack in plain English (optional)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              We extract structured volumes for your review first — cost math never uses an LLM.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {plainEnglish.length} / {MAX_INTAKE_CHARS} chars
          </span>
        </div>

        <form onSubmit={handleExtractFromEnglish} className="space-y-3">
          <label htmlFor="plain-english-intake" className="sr-only">
            Describe your LLM workloads in plain English
          </label>
          <textarea
            id="plain-english-intake"
            rows={3}
            maxLength={MAX_INTAKE_CHARS}
            value={plainEnglish}
            onChange={(e) => setPlainEnglish(e.target.value)}
            placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
            className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
          />

          {intakeFallbackMsg ? (
            <div
              role="status"
              className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900 flex items-start gap-2"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <span>{intakeFallbackMsg}</span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={intakeLoading || aiAvailable === false || plainEnglish.trim().length < 10}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {intakeLoading ? "Extracting fields..." : "Extract Workload Fields"}
              </button>
              {aiAvailable === false ? (
                <span className="text-xs text-slate-500">
                  Using deterministic manual builder below
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500 mr-1">Quick examples:</span>
              {Object.entries(PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        </form>

        {/* Extracted Fields Review Step BEFORE Cost Calc */}
        {stagedLines ? (
          <div className="mt-5 rounded-xl border-2 border-amber-300 bg-amber-50/50 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Review Extracted Workloads Before Calculating
                </h3>
                <p className="text-xs text-slate-700">
                  {stagedSummary ??
                    "Verify the fields below. Values marked INFERRED were estimated from defaults."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStagedLines(null)}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
              >
                Discard extraction
              </button>
            </div>

            <div className="space-y-3">
              {stagedLines.map((line, idx) => {
                const providerModels = getModelsByProvider(line.provider);
                return (
                  <div
                    key={line.id}
                    className="rounded-lg bg-white border border-amber-200 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
                  >
                    <div>
                      <label
                        htmlFor={`staged-label-${idx}`}
                        className="block text-[11px] font-semibold text-slate-700 mb-1"
                      >
                        Workload Name
                      </label>
                      <input
                        id={`staged-label-${idx}`}
                        type="text"
                        value={line.label}
                        onChange={(e) => updateStagedLine(idx, { label: e.target.value })}
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`staged-model-${idx}`}
                        className="block text-[11px] font-semibold text-slate-700 mb-1"
                      >
                        Provider & Model
                        <InferredTag field="modelId" inferred={line.inferredFields} />
                      </label>
                      <select
                        id={`staged-model-${idx}`}
                        value={line.modelId}
                        onChange={(e) => {
                          const found = MODELS.find((m) => m.id === e.target.value);
                          if (found) {
                            updateStagedLine(idx, {
                              provider: found.provider,
                              modelId: found.id,
                            });
                          }
                        }}
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                      >
                        {MODELS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.providerName} — {m.name}
                          </option>
                        ))}
                        {providerModels.length === 0 ? null : null}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`staged-req-${idx}`}
                        className="block text-[11px] font-semibold text-slate-700 mb-1"
                      >
                        Requests / month
                        <InferredTag field="requestsPerMonth" inferred={line.inferredFields} />
                      </label>
                      <input
                        id={`staged-req-${idx}`}
                        type="number"
                        min={1}
                        value={line.requestsPerMonth}
                        onChange={(e) =>
                          updateStagedLine(idx, {
                            requestsPerMonth: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 tabular-nums"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`staged-qual-${idx}`}
                        className="block text-[11px] font-semibold text-slate-700 mb-1"
                      >
                        Quality Requirement
                        <InferredTag field="qualityRequirement" inferred={line.inferredFields} />
                      </label>
                      <select
                        id={`staged-qual-${idx}`}
                        value={line.qualityRequirement}
                        onChange={(e) =>
                          updateStagedLine(idx, {
                            qualityRequirement: e.target.value as QualityRequirement,
                          })
                        }
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                      >
                        {Object.entries(QUALITY_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={applyStagedAndCalculate}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm px-4 py-2.5 transition"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Confirm Fields & Calculate Savings
            </button>
          </div>
        ) : null}
      </section>

      {/* 2. Manual Multi-Line Workload Form */}
      <section
        aria-labelledby="builder-heading"
        className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="builder-heading" className="text-base sm:text-lg font-bold text-slate-900">
              Workload Breakdown ({workloads.length}{" "}
              {workloads.length === 1 ? "line" : "lines"})
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              All 6 providers include Flagship, Mid-tier, and Smallest models. Changes autosave locally.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setWorkloads(DEFAULT_WORKLOADS);
                setReport(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={addLine}
              disabled={workloads.length >= 25}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add workload line
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {workloads.map((line, index) => {
            const providerModels = getModelsByProvider(line.provider);
            const selectedModel =
              MODELS.find((m) => m.id === line.modelId) ?? providerModels[0];

            return (
              <div
                key={line.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                  <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <label htmlFor={`label-${line.id}`} className="sr-only">
                      Workload line {index + 1} name
                    </label>
                    <input
                      id={`label-${line.id}`}
                      type="text"
                      maxLength={120}
                      value={line.label}
                      onChange={(e) => updateLine(index, { label: e.target.value })}
                      placeholder="Workload name (e.g. Support bot)"
                      className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => duplicateLine(index)}
                      aria-label={`Duplicate ${line.label}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </button>
                    {workloads.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        aria-label={`Remove ${line.label}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label
                      htmlFor={`provider-${line.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Provider
                    </label>
                    <select
                      id={`provider-${line.id}`}
                      value={line.provider}
                      onChange={(e) =>
                        updateLine(index, { provider: e.target.value as ProviderId })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                    >
                      {Object.entries(PROVIDER_LABELS).map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`model-${line.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Current Model
                    </label>
                    <select
                      id={`model-${line.id}`}
                      value={line.modelId}
                      onChange={(e) => updateLine(index, { modelId: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (${m.inputPer1M}/${m.outputPer1M})
                        </option>
                      ))}
                    </select>
                    {selectedModel ? (
                      <p className="mt-1 text-[11px] text-slate-500">
                        {selectedModel.pricingNote}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor={`task-${line.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Task Type
                    </label>
                    <select
                      id={`task-${line.id}`}
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(index, { taskType: e.target.value as TaskType })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                    >
                      {Object.entries(TASK_TYPE_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`quality-${line.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Quality Requirement
                    </label>
                    <select
                      id={`quality-${line.id}`}
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(index, {
                          qualityRequirement: e.target.value as QualityRequirement,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                    >
                      {Object.entries(QUALITY_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`reqs-${line.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Requests / month
                    </label>
                    <input
                      id={`reqs-${line.id}`}
                      type="number"
                      min={1}
                      max={1_000_000_000}
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(index, {
                          requestsPerMonth: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`in-tokens-${line.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Avg input tokens / req
                    </label>
                    <input
                      id={`in-tokens-${line.id}`}
                      type="number"
                      min={1}
                      max={2_000_000}
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(index, {
                          avgInputTokens: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`out-tokens-${line.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Avg output tokens / req
                    </label>
                    <input
                      id={`out-tokens-${line.id}`}
                      type="number"
                      min={0}
                      max={500_000}
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(index, {
                          avgOutputTokens: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor={`prefix-${line.id}`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Repeated prefix %
                      </label>
                      <input
                        id={`prefix-${line.id}`}
                        type="number"
                        min={0}
                        max={100}
                        value={line.repeatedPrefixPct}
                        onChange={(e) =>
                          updateLine(index, {
                            repeatedPrefixPct: Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0),
                            ),
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`waitable-${line.id}`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Can wait 24h %
                      </label>
                      <input
                        id={`waitable-${line.id}`}
                        type="number"
                        min={0}
                        max={100}
                        value={line.waitablePct}
                        onChange={(e) =>
                          updateLine(index, {
                            waitablePct: Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0),
                            ),
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Pricing verified Dec 16, 2026 against official OpenAI, Anthropic, Google, Mistral, DeepSeek, and Together AI rate cards.
          </p>
          <button
            type="button"
            onClick={handleCalculate}
            disabled={!validForCalc}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-sm px-6 py-3 shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            Calculate LLM Savings
          </button>
        </div>
      </section>

      {/* 3. Deterministic Results + Post-Results Lead Capture */}
      <div id="results-anchor" className="space-y-8">
        {report ? (
          <>
            <ReportView
              report={report}
              onRequestPriceAlert={() => setPriceAlertFocusTick((c) => c + 1)}
            />
            <LeadCaptureForm
              workloads={workloads}
              defaultNotifyPriceDrops={report.totals.totalSavings < 50}
              focusTriggerCount={priceAlertFocusTick}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
