import { z } from "zod";

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
]);

export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const TaskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
]);

export type TaskType = z.infer<typeof TaskTypeSchema>;

export const QualityRequirementSchema = z.enum([
  "frontier",
  "balanced",
  "cheapest",
]);

export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;

export type ModelQualityTier = "frontier" | "mid" | "budget";

export type ModelTaskTier = ModelQualityTier | "unsupported";

export type ModelPriceTier = "flagship" | "mid" | "smallest";

export interface ModelDefinition {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  priceTier: ModelPriceTier;
  /** Standard uncached input price per 1M tokens in USD */
  inputPer1M: number;
  /** Standard output price per 1M tokens in USD */
  outputPer1M: number;
  /** Cache write price per 1M tokens in USD, or null if caching is not priced/supported */
  cacheWritePer1M: number | null;
  /** Cache read price per 1M tokens in USD, or null if caching is not priced/supported */
  cacheReadPer1M: number | null;
  /** Batch API discount fraction (e.g. 0.50 = 50% off standard/non-cached rates) */
  batchDiscount: number;
  /** Human-readable note on caching & batch mechanics */
  pricingNote: string;
  /** Official pricing URL cited in PRICING_SOURCES.md */
  sourceUrl: string;
  /** Quality tier per task type, grounded in MODEL_TIERS.md */
  taskTiers: Record<TaskType, ModelTaskTier>;
}

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1).max(120),
  provider: ProviderIdSchema,
  modelId: z.string().min(1).max(120),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(0).max(500_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  waitablePct: z.number().finite().min(0).max(100),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadInputListSchema = z
  .array(WorkloadLineSchema)
  .min(1, "Add at least one workload line")
  .max(25, "Maximum 25 workload lines per report");

export interface LeverBreakdown {
  baselineCost: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  commitSavings: number;
  finalCost: number;
}

export interface ModelAlternativeOption {
  modelId: string;
  provider: ProviderId;
  providerName: string;
  modelName: string;
  qualityTier: ModelQualityTier;
  monthlyCostWithLevers: number;
  listInputPer1M: number;
  listOutputPer1M: number;
  tradeOff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModelId: string;
  currentModelName: string;
  currentProviderName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProviderName: string;
  recommendedChangeSummary: string;
  reason: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  repeatedPrefixPct: number;
  waitablePct: number;
  levers: LeverBreakdown;
  totalSavings: number;
  savingsPct: number;
  top3Options: ModelAlternativeOption[];
}

export interface OptimizationReport {
  lines: LineOptimizationResult[];
  totals: LeverBreakdown & {
    totalSavings: number;
    annualSavings: number;
    savingsPct: number;
  };
  assumptions: {
    leverOrder: string[];
    cacheHitRate: number;
    routingEasyShare: number;
    commitDiscountPct: number;
  };
}

export const InferredFieldSchema = z.enum([
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "waitablePct",
]);

export type InferredField = z.infer<typeof InferredFieldSchema>;

export const ExtractedWorkloadLineSchema = WorkloadLineSchema.extend({
  inferredFields: z.array(InferredFieldSchema).default([]),
  extractionNotes: z.string().max(300).optional(),
});

export type ExtractedWorkloadLine = z.infer<typeof ExtractedWorkloadLineSchema>;

export const IntakeLLMResponseSchema = z.object({
  lines: z.array(ExtractedWorkloadLineSchema).min(1).max(10),
  overallSummary: z.string().max(400).optional(),
});

export type IntakeLLMResponse = z.infer<typeof IntakeLLMResponseSchema>;

export const SpendBandSchema = z.enum([
  "under_500",
  "500_to_2k",
  "2k_to_10k",
  "10k_to_50k",
  "over_50k",
]);

export type SpendBand = z.infer<typeof SpendBandSchema>;

export const LeadCaptureRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(200),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(120).optional().default(""),
  monthlySpendBand: SpendBandSchema.optional(),
  notifyPriceDrops: z.boolean().optional().default(false),
  workloads: WorkloadInputListSchema,
});

export type LeadCaptureRequest = z.infer<typeof LeadCaptureRequestSchema>;

export interface PublicReportData {
  slug: string;
  createdAt: string;
  workloads: WorkloadLine[];
  report: OptimizationReport;
}
