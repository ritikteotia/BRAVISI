import {
  type GeoRunResult,
  type EntityProfile,
  type BuyerPrompt,
  type LlmModelId,
} from "./schemas";
import { crawlWebsite, extractEntityProfile } from "./crawler";
import { generateBuyerPrompts } from "./prompt-generator";
import { executeMultiModelRun } from "./adapters";
import { batchParseRawResponses } from "./parser";
import {
  calculateAiVisibilityScore,
  calculateProductHealthScore,
  calculateModelBreakdown,
  CURRENT_SCORING_VERSION,
} from "./scoring";
import { analyzeCompetitorIntelligence } from "./competitors";
import { generateEvidenceBackedActions } from "./actions-engine";

export interface GeoRunInput {
  targetUrl: string;
  brandName?: string;
  productName?: string;
  category?: string;
  region?: string;
  language?: string;
  competitors?: string[];
  selectedModels?: LlmModelId[];
  iterations?: number; // 3 to 5
  spendCapUsd?: number;
  promptsOverride?: BuyerPrompt[];
  onProgress?: (stage: string, progressPercent: number) => void;
}

/**
 * End-to-End GEO Audit Pipeline Orchestrator
 */
export async function runCompleteGeoPipeline(
  input: GeoRunInput
): Promise<GeoRunResult> {
  const {
    targetUrl,
    brandName,
    category,
    region = "global",
    language = "en",
    competitors = [],
    selectedModels = ["chatgpt", "gemini", "claude", "perplexity"],
    iterations = 3,
    spendCapUsd = 10.0,
    promptsOverride,
    onProgress,
  } = input;

  const runId = `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  // Stage 1: Technical Crawling & Entity Profiling
  if (onProgress) onProgress("Crawling website and auditing AI crawler readiness...", 10);
  const crawlData = await crawlWebsite(targetUrl, brandName || "");

  let entityProfile: EntityProfile;
  if (onProgress) onProgress("Extracting canonical entity profile and factual parameters...", 20);
  entityProfile = await extractEntityProfile(targetUrl, brandName, category, competitors);
  entityProfile.region = region;
  entityProfile.language = language;
  if (input.productName) entityProfile.productName = input.productName;

  // Stage 2: Prompt Generation
  let prompts: BuyerPrompt[];
  if (promptsOverride && promptsOverride.length >= 10) {
    prompts = promptsOverride;
  } else {
    if (onProgress) onProgress("Generating categorized buyer research prompts...", 35);
    prompts = await generateBuyerPrompts(entityProfile, 36);
  }

  // Stage 3: Multi-Model Crawling via Provider Adapters
  if (onProgress) onProgress(`Dispatching multi-model queries across ${selectedModels.length} models (${iterations}x variance)...`, 50);
  const batchResult = await executeMultiModelRun({
    runId,
    entityProfile,
    prompts,
    selectedModels,
    iterations,
    spendCapUsd,
    concurrency: 4,
  });

  // Stage 4: Two-Tier Response Parsing & Fact Checking
  if (onProgress) onProgress("Parsing raw responses, resolving aliases, and verifying factual claims...", 70);
  const parsedResponses = await batchParseRawResponses(batchResult.rawResponses, entityProfile);

  // Stage 5: Dual Scoring Engines
  if (onProgress) onProgress("Calculating AI Visibility & Product Health mathematical matrices...", 85);
  const visibilityScore = calculateAiVisibilityScore(parsedResponses);
  const healthScore = calculateProductHealthScore(parsedResponses, crawlData);
  const modelBreakdown = calculateModelBreakdown(parsedResponses);

  // Stage 6: Competitor Analysis & Actions Engine
  if (onProgress) onProgress("Benchmarking competitors and generating evidence-backed actions...", 95);
  const competitorAnalysis = analyzeCompetitorIntelligence(
    parsedResponses,
    batchResult.rawResponses,
    entityProfile
  );

  const actions = generateEvidenceBackedActions({
    profile: entityProfile,
    parsedResponses,
    rawResponses: batchResult.rawResponses,
    competitors: competitorAnalysis,
    healthScore,
    visibilityScore,
  });

  if (onProgress) onProgress("GEO audit completed successfully.", 100);

  return {
    runId,
    timestamp: new Date().toISOString(),
    entityProfile,
    prompts,
    rawResponses: batchResult.rawResponses,
    parsedResponses,
    visibilityScore,
    healthScore,
    modelBreakdown,
    competitors: competitorAnalysis,
    actions,
    costEstimate: {
      estimatedCostUsd: batchResult.actualCostUsd,
      actualCostUsd: batchResult.actualCostUsd,
      totalApiQueries: batchResult.totalQueriesExecuted,
      spendCapUsd,
    },
    scoringVersion: CURRENT_SCORING_VERSION,
  };
}
