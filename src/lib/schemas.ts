import { z } from "zod";

// ============================================================
// BRAVISI — Analysis Response Schema (Zod + TypeScript)
// ============================================================

// ── Mention Distribution ─────────────────────────────────────

export const MentionDistributionSchema = z.object({
  model: z.string(),
  percentage: z.number().min(0).max(100),
});

export type MentionDistribution = z.infer<typeof MentionDistributionSchema>;

// ── Competitor Score ─────────────────────────────────────────

export const CompetitorScoreSchema = z.object({
  name: z.string(),
  score: z.number().min(0).max(100),
  difference: z.number(), // relative to user's brand, can be negative
});

export type CompetitorScore = z.infer<typeof CompetitorScoreSchema>;

// ── Recommended Action ───────────────────────────────────────

export const RecommendedActionSchema = z.object({
  type: z.enum(["critical", "warning", "info"]),
  title: z.string(),
  description: z.string(),
});

export type RecommendedAction = z.infer<typeof RecommendedActionSchema>;

// ── Content Gap ──────────────────────────────────────────────

export const ContentGapSchema = z.object({
  query: z.string(),
  intent: z.enum(["High", "Medium", "Low"]),
});

export type ContentGap = z.infer<typeof ContentGapSchema>;

// ── Detailed Audit Data ──────────────────────────────────────

export const AuditItemSchema = z.object({
  name: z.string(),
  status: z.enum(["pass", "fail", "warning"]),
  category: z.string(),
  impact: z.string(),
  why: z.string(),
  howToFix: z.string(),
  autoFix: z.string().optional(),
});

export type AuditItem = z.infer<typeof AuditItemSchema>;

export const AuditDataSchema = z.object({
  score: z.number().min(0).max(100),
  items: z.array(AuditItemSchema),
  latencyMs: z.number().optional(),
});

export type AuditData = z.infer<typeof AuditDataSchema>;

// ── Citation Metrics ─────────────────────────────────────────

export const CitationResultSchema = z.object({
  model: z.string(),
  score: z.number(),
  mentions: z.number(),
  sentiment: z.enum(["Positive", "Neutral", "Negative"]),
  recommendationRate: z.number(),
  color: z.string(),
});

export type CitationResult = z.infer<typeof CitationResultSchema>;

export const CitationMetricsSchema = z.object({
  citationFrequency: z.number(),
  citationShare: z.number(),
  brandPresenceScore: z.number(),
  recommendationRate: z.number(),
  results: z.array(CitationResultSchema),
  insights: z.array(z.string()),
});

export type CitationMetrics = z.infer<typeof CitationMetricsSchema>;

// ── Competitor Deep Dive ─────────────────────────────────────

export const CompetitorDetailSchema = z.object({
  name: z.string(),
  overallScore: z.number(),
  mentionRate: z.number(),
  sentiment: z.string(),
  scores: z.object({
    documentation: z.number(),
    knowledgeBase: z.number(),
    contentTopics: z.number(),
    faqPresence: z.number(),
    schemaMarkup: z.number(),
    geoReadiness: z.number(),
  }),
  missingTopics: z.array(z.string()),
  missingSchemas: z.array(z.string()),
});

export type CompetitorDetail = z.infer<typeof CompetitorDetailSchema>;

// ── GEO Score Category ───────────────────────────────────────

export const GeoScoreCategorySchema = z.object({
  name: z.string(),
  score: z.number(),
  weight: z.number(),
  color: z.string(),
  description: z.string(),
  details: z.string(),
});

export type GeoScoreCategory = z.infer<typeof GeoScoreCategorySchema>;

// ── Content Strategy Idea ────────────────────────────────────

export const ContentStrategyIdeaSchema = z.object({
  title: z.string(),
  type: z.enum(["Blog", "FAQ", "Comparison", "Landing Page", "Knowledge Base", "GEO Content"]),
  searchIntent: z.enum(["High", "Medium", "Low"]),
  priority: z.number(),
  expectedImpact: z.string(),
  description: z.string(),
});

export type ContentStrategyIdea = z.infer<typeof ContentStrategyIdeaSchema>;

// ── Roadmap Phase & Task ─────────────────────────────────────

export const RoadmapTaskSchema = z.object({
  title: z.string(),
  category: z.enum(["Technical", "Content", "Authority", "Schema"]),
  impact: z.enum(["Critical", "High", "Medium"]),
  description: z.string(),
});

export type RoadmapTask = z.infer<typeof RoadmapTaskSchema>;

export const RoadmapPhaseSchema = z.object({
  period: z.string(),
  label: z.string(),
  tasks: z.array(RoadmapTaskSchema),
});

export type RoadmapPhase = z.infer<typeof RoadmapPhaseSchema>;

// ── Intelligence Insights ────────────────────────────────────

export const IntelligenceInsightsSchema = z.object({
  presenceLevel: z.string(),
  presenceDesc: z.string(),
  primaryPositioning: z.string(),
  modelNarratives: z.array(
    z.object({
      model: z.string(),
      narrative: z.string(),
    })
  ),
});

export type IntelligenceInsights = z.infer<typeof IntelligenceInsightsSchema>;

// ── Full Analysis Result ─────────────────────────────────────

export const AnalysisResultSchema = z.object({
  domainName: z.string(),
  brandName: z.string(),
  productUrl: z.string(),
  overallScore: z.number().min(0).max(100),
  sentiment: z.enum(["Positive", "Neutral", "Negative"]),
  totalMentions: z.number().int().nonnegative(),
  mentionDistribution: z.array(MentionDistributionSchema),
  competitorScores: z.array(CompetitorScoreSchema),
  recommendedActions: z.array(RecommendedActionSchema),
  contentGaps: z.array(ContentGapSchema),
  isFamous: z.boolean().optional(),
  executiveSummary: z.string().optional(),
  auditData: AuditDataSchema.optional(),
  citationMetrics: CitationMetricsSchema.optional(),
  competitorDetails: z.array(CompetitorDetailSchema).optional(),
  geoScores: z.array(GeoScoreCategorySchema).optional(),
  contentIdeas: z.array(ContentStrategyIdeaSchema).optional(),
  roadmapPhases: z.array(RoadmapPhaseSchema).optional(),
  intelligenceInsights: IntelligenceInsightsSchema.optional(),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

// ============================================================
// BRAVISI — UPGRADED GEO ENGINE SPECIFICATION DATA MODELS
// ============================================================

// ── Entity Profile ───────────────────────────────────────────
export const PricingModelEnum = z.enum([
  "Free",
  "Freemium",
  "Subscription",
  "One-Time",
  "Enterprise",
  "Custom",
  "Unknown",
]);
export type PricingModel = z.infer<typeof PricingModelEnum>;

export const EntityProfileSchema = z.object({
  url: z.string(),
  domain: z.string(),
  productName: z.string(),
  brandName: z.string(),
  aliases: z.array(z.string()).default([]),
  category: z.string(),
  subCategory: z.string().optional(),
  keyFeatures: z.array(z.string()).default([]),
  pricing: z.object({
    model: PricingModelEnum.default("Unknown"),
    startingPrice: z.string().optional(),
    summary: z.string().optional(),
  }),
  positioning: z.string(),
  targetAudience: z.array(z.string()).default([]),
  region: z.string().default("global"),
  language: z.string().default("en"),
  competitors: z.array(z.string()).default([]),
  isVerified: z.boolean().default(false),
  extractedAt: z.string(),
});
export type EntityProfile = z.infer<typeof EntityProfileSchema>;

// ── Buyer Prompt ─────────────────────────────────────────────
export const PromptCategoryEnum = z.enum([
  "discovery",
  "comparison",
  "alternatives",
  "use_case",
  "pricing",
  "trust",
]);
export type PromptCategory = z.infer<typeof PromptCategoryEnum>;

export const BuyerPromptSchema = z.object({
  id: z.string(),
  category: PromptCategoryEnum,
  categoryLabel: z.string(),
  text: z.string(),
  intent: z.enum(["High", "Medium", "Low"]),
  targetCompetitor: z.string().optional(),
  isCustom: z.boolean().default(false),
  enabled: z.boolean().default(true),
});
export type BuyerPrompt = z.infer<typeof BuyerPromptSchema>;

// ── Supported Models ─────────────────────────────────────────
export const LlmModelIdEnum = z.enum([
  "chatgpt",
  "gemini",
  "claude",
  "perplexity",
  "grok",
  "copilot",
  "google_aio",
]);
export type LlmModelId = z.infer<typeof LlmModelIdEnum>;

export const MODEL_METADATA: Record<
  LlmModelId,
  { name: string; provider: string; color: string; officialApi: string }
> = {
  chatgpt: { name: "ChatGPT (GPT-4o)", provider: "OpenAI", color: "#10a37f", officialApi: "OpenAI API" },
  gemini: { name: "Gemini 2.5 Flash", provider: "Google", color: "#4285f4", officialApi: "Google GenAI API" },
  claude: { name: "Claude 3.5 Sonnet", provider: "Anthropic", color: "#d97706", officialApi: "Anthropic API" },
  perplexity: { name: "Perplexity Sonar", provider: "Perplexity", color: "#06b6d4", officialApi: "Perplexity API" },
  grok: { name: "Grok 2", provider: "xAI", color: "#ec4899", officialApi: "xAI API" },
  copilot: { name: "Microsoft Copilot", provider: "Microsoft", color: "#8b5cf6", officialApi: "Azure / Bing Index" },
  google_aio: { name: "Google AI Overviews", provider: "Google", color: "#ea4335", officialApi: "Google Search SGE" },
};

// ── Raw LLM Response (Traceability) ──────────────────────────
export const RawLlmResponseSchema = z.object({
  id: z.string(),
  runId: z.string(),
  promptId: z.string(),
  promptText: z.string(),
  promptCategory: PromptCategoryEnum,
  modelId: LlmModelIdEnum,
  modelVersion: z.string(),
  iteration: z.number().int().min(1).max(5),
  region: z.string().default("global"),
  timestamp: z.string(),
  latencyMs: z.number(),
  rawText: z.string(),
  citations: z.array(z.string()).default([]),
  finishReason: z.string().optional(),
});
export type RawLlmResponse = z.infer<typeof RawLlmResponseSchema>;

// ── Parsed LLM Response ──────────────────────────────────────
export const FactualClaimAuditSchema = z.object({
  claim: z.string(),
  isAccurate: z.boolean(),
  hallucinationType: z.enum(["none", "pricing", "feature", "compliance", "outdated"]).default("none"),
  notes: z.string().optional(),
});
export type FactualClaimAudit = z.infer<typeof FactualClaimAuditSchema>;

export const ParsedLlmResponseSchema = z.object({
  id: z.string(),
  rawResponseId: z.string(),
  promptId: z.string(),
  promptText: z.string(),
  promptCategory: PromptCategoryEnum,
  modelId: LlmModelIdEnum,
  iteration: z.number(),
  brandMentioned: z.boolean(),
  brandAliasMatched: z.string().nullable(),
  rankPosition: z.number().nullable(), // 1 = 1st recommendation, 2 = 2nd, etc.
  isRecommended: z.boolean(),
  recommendationStrength: z.enum([
    "exclusive",
    "top_pick",
    "alternative",
    "neutral",
    "negative",
    "none",
  ]),
  sentimentScore: z.number().min(-1).max(1), // -1.0 to +1.0
  sentimentLabel: z.enum(["Positive", "Neutral", "Negative"]),
  citedDomains: z.array(z.string()).default([]),
  competitorMentions: z.array(
    z.object({
      name: z.string(),
      rankPosition: z.number().nullable(),
      isRecommended: z.boolean(),
    })
  ).default([]),
  factualClaims: z.array(FactualClaimAuditSchema).default([]),
  hallucinationsDetected: z.number().default(0),
});
export type ParsedLlmResponse = z.infer<typeof ParsedLlmResponseSchema>;

// ── AI Visibility Score Breakdown (Strict 6-Part Formula) ────
export const AiVisibilityScoreBreakdownSchema = z.object({
  overallScore: z.number().min(0).max(100),
  mentionRateScore: z.number().min(0).max(100), // 30% weight
  positionProminenceScore: z.number().min(0).max(100), // 20% weight
  citationShareScore: z.number().min(0).max(100), // 15% weight
  sentimentRecommendationScore: z.number().min(0).max(100), // 15% weight
  factualAccuracyScore: z.number().min(0).max(100), // 10% weight
  crossModelConsistencyScore: z.number().min(0).max(100), // 10% weight
  confidenceLevel: z.enum(["High", "Medium", "Low"]),
  varianceStdDev: z.number(),
  scoringVersion: z.string().default("geo_v1.0.0"),
});
export type AiVisibilityScoreBreakdown = z.infer<typeof AiVisibilityScoreBreakdownSchema>;

// ── Content Readiness Audit ──────────────────────────────────
export const ContentReadinessSchema = z.object({
  score: z.number().min(0).max(100),
  robotsAllowed: z.boolean(),
  blockedBots: z.array(z.string()),
  schemasDetected: z.array(z.string()),
  hasLlmsTxt: z.boolean(),
  pageClarityScore: z.number().min(0).max(100),
  details: z.array(z.string()),
});
export type ContentReadiness = z.infer<typeof ContentReadinessSchema>;

// ── Product Health Score Breakdown ───────────────────────────
export const ProductHealthScoreBreakdownSchema = z.object({
  overallScore: z.number().min(0).max(100),
  accuracyScore: z.number().min(0).max(100),
  sentimentScore: z.number().min(0).max(100),
  hallucinationRate: z.number().min(0).max(100), // % of runs with hallucinated/outdated claims
  citedSourceQualityScore: z.number().min(0).max(100),
  contentReadiness: ContentReadinessSchema,
  confidenceLevel: z.enum(["High", "Medium", "Low"]),
  scoringVersion: z.string().default("geo_v1.0.0"),
});
export type ProductHealthScoreBreakdown = z.infer<typeof ProductHealthScoreBreakdownSchema>;

// ── Per-Model Breakdown ──────────────────────────────────────
export const ModelPerformanceSchema = z.object({
  modelId: LlmModelIdEnum,
  name: z.string(),
  provider: z.string(),
  color: z.string(),
  visibilityScore: z.number(),
  mentionRate: z.number(),
  avgRank: z.number().nullable(),
  recommendationRate: z.number(),
  sentimentScore: z.number(),
  accuracyScore: z.number(),
  hallucinationCount: z.number(),
  totalQueriesEvaluated: z.number(),
  topCitedDomains: z.array(z.string()),
  narrativeSummary: z.string(),
});
export type ModelPerformance = z.infer<typeof ModelPerformanceSchema>;

// ── Competitor Head-to-Head Comparison ───────────────────────
export const CompetitorComparisonResultSchema = z.object({
  name: z.string(),
  domain: z.string().optional(),
  shareOfVoice: z.number().min(0).max(100), // % mentions across prompt corpus
  headToHeadWinRate: z.number().min(0).max(100), // % where competitor beat target product
  headToHeadMatches: z.number(),
  averageRank: z.number().nullable(),
  sentimentScore: z.number(),
  gapPrompts: z.array(
    z.object({
      promptId: z.string(),
      promptText: z.string(),
      competitorRank: z.number().nullable(),
    })
  ),
  associatedAttributes: z.array(z.string()),
  commonCitingDomains: z.array(z.string()),
});
export type CompetitorComparisonResult = z.infer<typeof CompetitorComparisonResultSchema>;

// ── Evidence-Backed Action Item ──────────────────────────────
export const ActionCategoryEnum = z.enum([
  "source_gaps",
  "content_fixes",
  "structured_data",
  "reviews",
  "pr",
]);
export type ActionCategory = z.infer<typeof ActionCategoryEnum>;

export const EvidenceBackedActionSchema = z.object({
  id: z.string(),
  category: ActionCategoryEnum,
  categoryLabel: z.string(),
  title: z.string(),
  description: z.string(),
  expectedImpact: z.enum(["High", "Medium", "Low"]),
  effort: z.enum(["Hours", "Days", "Weeks"]),
  priorityScore: z.number().min(1).max(10), // 10 is highest priority
  evidenceQuotes: z.array(
    z.object({
      promptText: z.string(),
      modelId: LlmModelIdEnum,
      quote: z.string(),
      rawResponseId: z.string().optional(),
    })
  ),
  howToImplement: z.string(),
  affectedCompetitors: z.array(z.string()).default([]),
});
export type EvidenceBackedAction = z.infer<typeof EvidenceBackedActionSchema>;

// ── Comprehensive GEO Run Result ─────────────────────────────
export const GeoRunResultSchema = z.object({
  runId: z.string(),
  timestamp: z.string(),
  entityProfile: EntityProfileSchema,
  prompts: z.array(BuyerPromptSchema),
  rawResponses: z.array(RawLlmResponseSchema),
  parsedResponses: z.array(ParsedLlmResponseSchema),
  visibilityScore: AiVisibilityScoreBreakdownSchema,
  healthScore: ProductHealthScoreBreakdownSchema,
  modelBreakdown: z.array(ModelPerformanceSchema),
  competitors: z.array(CompetitorComparisonResultSchema),
  actions: z.array(EvidenceBackedActionSchema),
  costEstimate: z.object({
    estimatedCostUsd: z.number(),
    actualCostUsd: z.number(),
    totalApiQueries: z.number(),
    spendCapUsd: z.number(),
  }),
  scoringVersion: z.string().default("geo_v1.0.0"),
});
export type GeoRunResult = z.infer<typeof GeoRunResultSchema>;
