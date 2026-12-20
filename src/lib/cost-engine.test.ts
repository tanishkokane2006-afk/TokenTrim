import { describe, expect, it } from "vitest";
import {
  computeEffectiveCacheHitRate,
  optimizeWorkloadLine,
  optimizeWorkloads,
} from "./cost-engine";
import { MODELS } from "./models";
import type { WorkloadLine } from "./types";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    label: "Customer support bot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "balanced",
    repeatedPrefixPct: 60,
    waitablePct: 0,
    ...overrides,
  };
}

describe("cost-engine", () => {
  it("computes exact baseline cost from official list pricing", () => {
    const line = makeLine({
      provider: "openai",
      modelId: "gpt-6.3-astra", // $8/1M input, $40/1M output
      requestsPerMonth: 1_000,
      avgInputTokens: 1_000, // 1M total input tokens -> $8
      avgOutputTokens: 1_000, // 1M total output tokens -> $40
      repeatedPrefixPct: 0,
      waitablePct: 0,
    });
    const result = optimizeWorkloadLine(line);
    expect(result.levers.baselineCost).toBeCloseTo(48.0, 6);
  });

  it("never double counts levers: sum of savings + finalCost equals baselineCost and caching uses post-downgrade model", () => {
    const line = makeLine({
      provider: "openai",
      modelId: "gpt-6.3-astra", // $8/$40
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 400,
      taskType: "classification", // mid-tier models qualify as frontier; balanced allows mid/frontier
      qualityRequirement: "balanced",
      repeatedPrefixPct: 50,
      waitablePct: 80,
    });

    const result = optimizeWorkloadLine(line);
    const {
      baselineCost,
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      commitSavings,
      finalCost,
    } = result.levers;

    // Exact accounting identity: no double counting and no missing dollars
    const reconstructedBaseline =
      downgradeSavings +
      cachingSavings +
      batchSavings +
      routingSavings +
      commitSavings +
      finalCost;
    expect(reconstructedBaseline).toBeCloseTo(baselineCost, 8);

    // Crucial check: caching savings must be strictly less than what caching would have saved on GPT-6.3 Astra!
    // On GPT-6.3 Astra, 50% of 200M input = 100M tokens * $8 = $800 uncached prefix.
    // On the downgraded model (Mistral Small 4 at $0.15/1M or similar), caching savings must be computed on the NEW model,
    // so cachingSavings is a tiny fraction of $800, NOT ~$700+ from Astra.
    expect(result.recommendedModelId).not.toBe("gpt-6.3-astra");
    expect(cachingSavings).toBeLessThan(20);
    // Batch savings only apply to remaining non-cached share, so batch + caching cannot exceed post-downgrade cost
    const afterDowngrade = baselineCost - downgradeSavings;
    expect(cachingSavings + batchSavings).toBeLessThan(afterDowngrade);
  });

  it("applies batch discount ONLY to the non-cached share when both repeatedPrefixPct and waitablePct are 100%", () => {
    const line = makeLine({
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 10_000,
      avgInputTokens: 1_000, // 10M input
      avgOutputTokens: 0, // 0 output so 100% of cost is cached prefix
      taskType: "chat",
      qualityRequirement: "frontier", // selects Mistral Large 4 (supports official prompt caching)
      repeatedPrefixPct: 100,
      waitablePct: 100,
    });
    const result = optimizeWorkloadLine(line);
    // Because 100% of input is cached prefix and output is 0, remaining non-cached share is $0 -> batchSavings MUST be 0!
    expect(result.levers.cachingSavings).toBeGreaterThan(0);
    expect(result.levers.batchSavings).toBeCloseTo(0, 8);
  });

  it("respects 'must stay frontier' quality requirement and disables routing downgrade", () => {
    const line = makeLine({
      provider: "openai",
      modelId: "gpt-6.3-astra",
      taskType: "agentic",
      qualityRequirement: "frontier",
      repeatedPrefixPct: 0,
      waitablePct: 0,
    });
    const result = optimizeWorkloadLine(line);
    // Recommended model must be frontier-rated for agentic
    const recModel = MODELS.find((m) => m.id === result.recommendedModelId)!;
    expect(recModel.taskTiers.agentic).toBe("frontier");
    // Must NOT route any percentage to a smaller non-frontier model
    expect(result.levers.routingSavings).toBe(0);
  });

  it("conservatively applies 0% caching savings for Together AI Llama models without a published cache rate card", () => {
    const line = makeLine({
      provider: "together",
      modelId: "llama-3.2-3b-turbo",
      requestsPerMonth: 50_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: "classification",
      qualityRequirement: "cheapest",
      repeatedPrefixPct: 80,
      waitablePct: 0,
    });
    const result = optimizeWorkloadLine(line);
    expect(result.recommendedModelId).toBe("llama-3.2-3b-turbo");
    expect(result.levers.cachingSavings).toBe(0);
  });

  it("scales effective cache hit rate down for low-volume workloads below 720 req/mo", () => {
    expect(computeEffectiveCacheHitRate(1)).toBe(0);
    expect(computeEffectiveCacheHitRate(720)).toBeCloseTo(0.9, 6);
    expect(computeEffectiveCacheHitRate(10_000)).toBeCloseTo(0.9, 6);
    expect(computeEffectiveCacheHitRate(100)).toBeLessThan(0.2);
  });

  it("aggregates multiple workload lines accurately and returns top 3 qualifying options", () => {
    const report = optimizeWorkloads([
      makeLine({ id: "l1", label: "Support chat" }),
      makeLine({
        id: "l2",
        label: "Nightly ticket tagger",
        provider: "anthropic",
        modelId: "claude-fable-5-2",
        requestsPerMonth: 200_000,
        avgInputTokens: 800,
        avgOutputTokens: 50,
        taskType: "classification",
        qualityRequirement: "cheapest",
        repeatedPrefixPct: 40,
        waitablePct: 100,
      }),
    ]);

    expect(report.lines).toHaveLength(2);
    expect(report.lines[0]!.top3Options).toHaveLength(3);
    expect(report.totals.annualSavings).toBeCloseTo(report.totals.totalSavings * 12, 6);
    expect(report.totals.finalCost).toBeLessThan(report.totals.baselineCost);
  });

  it("never selects 3B-class models for code_generation or agentic tasks even under 'cheapest'", () => {
    const codeResult = optimizeWorkloadLine(
      makeLine({
        id: "code-cheapest",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        taskType: "code_generation",
        qualityRequirement: "cheapest",
      }),
    );
    const agenticResult = optimizeWorkloadLine(
      makeLine({
        id: "agent-cheapest",
        provider: "anthropic",
        modelId: "claude-fable-5-2",
        taskType: "agentic",
        qualityRequirement: "cheapest",
      }),
    );

    const threeBModels = new Set(["ministral-3-3b", "llama-3.2-3b-turbo"]);
    expect(threeBModels.has(codeResult.recommendedModelId)).toBe(false);
    expect(threeBModels.has(agenticResult.recommendedModelId)).toBe(false);
    for (const opt of codeResult.top3Options) {
      expect(threeBModels.has(opt.modelId)).toBe(false);
    }
    for (const opt of agenticResult.top3Options) {
      expect(threeBModels.has(opt.modelId)).toBe(false);
    }
  });

  it("produces sane 'cheapest that works' recommendations for every task type", () => {
    const taskTypes = [
      "chat",
      "classification",
      "summarisation",
      "code_generation",
      "rag_qa",
      "agentic",
    ] as const;

    for (const taskType of taskTypes) {
      const res = optimizeWorkloadLine(
        makeLine({
          id: `sanity-${taskType}`,
          provider: "openai",
          modelId: "gpt-6.3-astra",
          taskType,
          qualityRequirement: "cheapest",
        }),
      );
      const rec = MODELS.find((m) => m.id === res.recommendedModelId)!;
      expect(rec.taskTiers[taskType]).not.toBe("unsupported");
      expect(res.levers.finalCost).toBeLessThan(res.levers.baselineCost);
    }
  });
});
