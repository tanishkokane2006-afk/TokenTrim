import { MODELS, getModelOrThrow } from "./models";
import type {
  LeverBreakdown,
  LineOptimizationResult,
  ModelAlternativeOption,
  ModelDefinition,
  ModelQualityTier,
  ModelTaskTier,
  OptimizationReport,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "./types";

/**
 * Modeling assumptions (surfaced in ARCHITECTURE.md and the Results UI):
 * 1. CACHE_HIT_RATE_HIGH_VOLUME (0.90): Repeated system prompts/few-shot blocks at steady traffic
 *    achieve ~90% cache reads and ~10% TTL cache writes across 5m–30m provider TTL windows.
 * 2. CACHE_HIGH_VOLUME_THRESHOLD (720 req/mo): 720 requests/month equals ~1 request/hour; below
 *    that rate, 5m–30m caches expire between calls, so effective hit rate scales down linearly.
 * 3. ROUTING_EASY_SHARE_BALANCED (0.35): For "good enough is fine" workloads, production traffic
 *    typically splits ~35% easy/boilerplate turns (routable to a budget model) and ~65% hard turns.
 * 4. DeepSeek Off-Peak = Batch: DeepSeek publishes no separate 24h Batch SKU, instead granting a
 *    flat 50% discount outside peak UTC windows (01:00–04:00 & 06:00–10:00 UTC Mon–Fri), which
 *    maps directly to the waitable-24h share.
 * 5. METERLINE_COMMIT_DISCOUNT (0.20): Meterline pooled committed capacity passes a flat 20% off
 *    remaining post-routing list spend.
 */
export const CACHE_HIT_RATE_HIGH_VOLUME = 0.9;
export const CACHE_HIGH_VOLUME_THRESHOLD = 720; // >= ~1 request/hour keeps 5m-30m caches warm
export const ROUTING_EASY_SHARE_BALANCED = 0.35;
export const METERLINE_COMMIT_DISCOUNT = 0.2;

export const LEVER_ORDER_EXPLANATION = [
  "1. Model Downgrade — Switch to the cheapest model meeting your quality tier for that task type.",
  "2. Prompt Caching — Apply the target model's real cache write/read rates to your repeated prefix (never counted on a replaced model).",
  "3. Batch Pricing — Apply the provider's 24h async batch discount only to the remaining non-cached token share.",
  "4. Difficulty Routing — For 'good enough' workloads above budget tier, route 35% easy real-time queries to a budget model (65% stay on the target model).",
  "5. Meterline Committed Capacity — Apply a flat 20% committed-use discount only to the remaining post-routing spend.",
];

export function modelMeetsRequirement(
  tier: ModelTaskTier,
  requirement: QualityRequirement,
): boolean {
  if (tier === "unsupported") {
    return false;
  }
  if (requirement === "frontier") {
    return tier === "frontier";
  }
  if (requirement === "balanced") {
    return tier === "frontier" || tier === "mid";
  }
  return true;
}

function listMonthlyCost(
  model: ModelDefinition,
  inputTokensM: number,
  outputTokensM: number,
): number {
  return inputTokensM * model.inputPer1M + outputTokensM * model.outputPer1M;
}

function findCheapestQualifyingModel(
  taskType: TaskType,
  requirement: QualityRequirement,
  inputTokensM: number,
  outputTokensM: number,
): ModelDefinition {
  const qualifying = MODELS.filter((m) =>
    modelMeetsRequirement(m.taskTiers[taskType], requirement),
  );
  if (qualifying.length === 0) {
    throw new Error(`No qualifying models for taskType=${taskType}, requirement=${requirement}`);
  }
  return qualifying.reduce((best, candidate) =>
    listMonthlyCost(candidate, inputTokensM, outputTokensM) <
    listMonthlyCost(best, inputTokensM, outputTokensM)
      ? candidate
      : best,
  );
}

/**
 * Computes effective caching hit rate.
 * Workloads under 720 requests/month (~1 req/hr) rarely keep 5m-30m caches warm,
 * so effective hit rate scales down proportionally to avoid overstating savings.
 */
export function computeEffectiveCacheHitRate(requestsPerMonth: number): number {
  if (requestsPerMonth <= 1) return 0;
  if (requestsPerMonth >= CACHE_HIGH_VOLUME_THRESHOLD) {
    return CACHE_HIT_RATE_HIGH_VOLUME;
  }
  return ((requestsPerMonth - 1) / CACHE_HIGH_VOLUME_THRESHOLD) * CACHE_HIT_RATE_HIGH_VOLUME;
}

/**
 * Evaluates a specific target model for a workload line from caching through commit.
 * Used both for the recommended model and for ranking Top 3 model options.
 */
function evaluateLeversFromModel(
  line: WorkloadLine,
  baselineCost: number,
  selectedModel: ModelDefinition,
): LeverBreakdown {
  const inputTokensM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
  const outputTokensM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;

  // Step 1: Model Downgrade
  const afterDowngradeCost = listMonthlyCost(selectedModel, inputTokensM, outputTokensM);
  const downgradeSavings = Math.max(0, baselineCost - afterDowngradeCost);

  // Step 2: Prompt Caching (applied strictly to selectedModel, never the replaced model)
  const prefixShare = line.repeatedPrefixPct / 100;
  const cachedPrefixTokensM = inputTokensM * prefixShare;
  const uncachedInputTokensM = inputTokensM * (1 - prefixShare);

  const uncachedInputCost = uncachedInputTokensM * selectedModel.inputPer1M;
  const outputCost = outputTokensM * selectedModel.outputPer1M;
  const prefixBaselineCost = cachedPrefixTokensM * selectedModel.inputPer1M;

  let cachingSavings = 0;
  let actualPrefixCost = prefixBaselineCost;

  if (
    prefixShare > 0 &&
    selectedModel.cacheReadPer1M !== null &&
    selectedModel.cacheWritePer1M !== null
  ) {
    const hitRate = computeEffectiveCacheHitRate(line.requestsPerMonth);
    const writeRate = 1 - hitRate;
    const prefixOptimizedCost =
      cachedPrefixTokensM *
      (hitRate * selectedModel.cacheReadPer1M + writeRate * selectedModel.cacheWritePer1M);

    if (prefixOptimizedCost < prefixBaselineCost) {
      cachingSavings = prefixBaselineCost - prefixOptimizedCost;
      actualPrefixCost = prefixOptimizedCost;
    }
  }

  const afterCachingCost = uncachedInputCost + actualPrefixCost + outputCost;

  // Step 3: Batch Pricing (applied ONLY to remaining non-cached share)
  const nonCachedCost = uncachedInputCost + outputCost;
  const waitableShare = line.waitablePct / 100;
  const batchSavings = nonCachedCost * waitableShare * selectedModel.batchDiscount;
  const afterBatchCost = afterCachingCost - batchSavings;

  // Step 4: Routing (35% easy / 65% hard split on real-time non-cached spend for 'balanced' workloads)
  let routingSavings = 0;
  const targetTier = selectedModel.taskTiers[line.taskType];
  if (line.qualityRequirement === "balanced" && targetTier !== "budget") {
    const cheapestBudgetModel = findCheapestQualifyingModel(
      line.taskType,
      "cheapest",
      inputTokensM,
      outputTokensM,
    );
    const nonWaitableNonCachedCost = nonCachedCost * (1 - waitableShare);
    const budgetNonWaitableNonCachedCost =
      (uncachedInputTokensM * cheapestBudgetModel.inputPer1M +
        outputTokensM * cheapestBudgetModel.outputPer1M) *
      (1 - waitableShare);

    if (budgetNonWaitableNonCachedCost < nonWaitableNonCachedCost) {
      routingSavings =
        (nonWaitableNonCachedCost - budgetNonWaitableNonCachedCost) *
        ROUTING_EASY_SHARE_BALANCED;
    }
  }

  const afterRoutingCost = afterBatchCost - routingSavings;

  // Step 5: Meterline Committed Capacity (flat 20% off remaining post-routing spend)
  const commitSavings = afterRoutingCost * METERLINE_COMMIT_DISCOUNT;
  const finalCost = Math.max(0, afterRoutingCost - commitSavings);

  return {
    baselineCost,
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    commitSavings,
    finalCost,
  };
}

function buildTradeOffNote(
  candidate: ModelDefinition,
  line: WorkloadLine,
  isCurrent: boolean,
): string {
  const tier = candidate.taskTiers[line.taskType];
  const notes: string[] = [];
  if (isCurrent) {
    notes.push("Current model");
  }
  if (tier === "frontier") {
    notes.push("Frontier accuracy on this task");
  } else if (tier === "mid") {
    notes.push("Balanced cost/quality tier");
  } else {
    notes.push("Maximum cost compression");
  }
  if (candidate.cacheReadPer1M === null) {
    notes.push("no guaranteed serverless cache rate card");
  } else {
    notes.push(`cache reads at $${candidate.cacheReadPer1M}/1M`);
  }
  return notes.join("; ") + ".";
}

function buildLineReason(
  currentModel: ModelDefinition,
  recommendedModel: ModelDefinition,
  levers: LeverBreakdown,
  line: WorkloadLine,
): string {
  const totalSavings = levers.baselineCost - levers.finalCost;
  if (totalSavings < 1) {
    return `${currentModel.name} is already near-optimal for this volume and quality constraint.`;
  }

  const parts: string[] = [];
  if (recommendedModel.id !== currentModel.id) {
    parts.push(
      `Switch from ${currentModel.name} to ${recommendedModel.name} (${recommendedModel.taskTiers[line.taskType]} tier for ${line.taskType.replace("_", " ")})`,
    );
  } else {
    parts.push(`Keep ${currentModel.name}`);
  }
  if (levers.cachingSavings > 0.5) {
    parts.push("enable prompt caching on the repeated prefix");
  }
  if (levers.batchSavings > 0.5) {
    parts.push(`move ${line.waitablePct}% waitable jobs to 24h batch`);
  }
  if (levers.routingSavings > 0.5) {
    parts.push("route easy queries (35%) to a budget model");
  }
  parts.push("and apply Meterline's 20% committed capacity rate");

  return parts.join(", ") + ".";
}

export function optimizeWorkloadLine(line: WorkloadLine): LineOptimizationResult {
  const currentModel = getModelOrThrow(line.provider === "together" || line.modelId ? line.modelId : "");
  const inputTokensM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
  const outputTokensM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;

  const baselineCost = listMonthlyCost(currentModel, inputTokensM, outputTokensM);

  // Choose cheapest qualifying model for Downgrade step (only switch if strictly cheaper than baseline)
  const cheapestQualifying = findCheapestQualifyingModel(
    line.taskType,
    line.qualityRequirement,
    inputTokensM,
    outputTokensM,
  );
  const cheapestListCost = listMonthlyCost(cheapestQualifying, inputTokensM, outputTokensM);
  const recommendedModel =
    cheapestListCost < baselineCost - 1e-9 ? cheapestQualifying : currentModel;

  const levers = evaluateLeversFromModel(line, baselineCost, recommendedModel);
  const totalSavings = Math.max(0, baselineCost - levers.finalCost);
  const savingsPct = baselineCost > 0 ? (totalSavings / baselineCost) * 100 : 0;

  // Compute Top 3 qualifying model options ranked by total optimized monthly cost
  const qualifyingModels = MODELS.filter((m) =>
    modelMeetsRequirement(m.taskTiers[line.taskType], line.qualityRequirement),
  );
  const optionCandidates: ModelAlternativeOption[] = qualifyingModels
    .map((candidate) => {
      const candidateLevers = evaluateLeversFromModel(line, baselineCost, candidate);
      const tier = candidate.taskTiers[line.taskType] as ModelQualityTier;
      return {
        modelId: candidate.id,
        provider: candidate.provider,
        providerName: candidate.providerName,
        modelName: candidate.name,
        qualityTier: tier,
        monthlyCostWithLevers: candidateLevers.finalCost,
        listInputPer1M: candidate.inputPer1M,
        listOutputPer1M: candidate.outputPer1M,
        tradeOff: buildTradeOffNote(candidate, line, candidate.id === currentModel.id),
      };
    })
    .sort((a, b) => a.monthlyCostWithLevers - b.monthlyCostWithLevers)
    .slice(0, 3);

  const recommendedChangeSummary =
    recommendedModel.id !== currentModel.id
      ? `${currentModel.name} -> ${recommendedModel.name}`
      : `Keep ${currentModel.name} + optimize delivery`;

  return {
    lineId: line.id,
    label: line.label,
    currentModelId: currentModel.id,
    currentModelName: currentModel.name,
    currentProviderName: currentModel.providerName,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.name,
    recommendedProviderName: recommendedModel.providerName,
    recommendedChangeSummary,
    reason: buildLineReason(currentModel, recommendedModel, levers, line),
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    repeatedPrefixPct: line.repeatedPrefixPct,
    waitablePct: line.waitablePct,
    levers,
    totalSavings,
    savingsPct,
    top3Options: optionCandidates,
  };
}

export function optimizeWorkloads(lines: WorkloadLine[]): OptimizationReport {
  const lineResults = lines.map(optimizeWorkloadLine);

  const totals = lineResults.reduce<LeverBreakdown>(
    (acc, item) => ({
      baselineCost: acc.baselineCost + item.levers.baselineCost,
      downgradeSavings: acc.downgradeSavings + item.levers.downgradeSavings,
      cachingSavings: acc.cachingSavings + item.levers.cachingSavings,
      batchSavings: acc.batchSavings + item.levers.batchSavings,
      routingSavings: acc.routingSavings + item.levers.routingSavings,
      commitSavings: acc.commitSavings + item.levers.commitSavings,
      finalCost: acc.finalCost + item.levers.finalCost,
    }),
    {
      baselineCost: 0,
      downgradeSavings: 0,
      cachingSavings: 0,
      batchSavings: 0,
      routingSavings: 0,
      commitSavings: 0,
      finalCost: 0,
    },
  );

  const totalSavings = Math.max(0, totals.baselineCost - totals.finalCost);
  const annualSavings = totalSavings * 12;
  const savingsPct =
    totals.baselineCost > 0 ? (totalSavings / totals.baselineCost) * 100 : 0;

  return {
    lines: lineResults,
    totals: {
      ...totals,
      totalSavings,
      annualSavings,
      savingsPct,
    },
    assumptions: {
      leverOrder: LEVER_ORDER_EXPLANATION,
      cacheHitRate: CACHE_HIT_RATE_HIGH_VOLUME,
      routingEasyShare: ROUTING_EASY_SHARE_BALANCED,
      commitDiscountPct: METERLINE_COMMIT_DISCOUNT,
    },
  };
}
