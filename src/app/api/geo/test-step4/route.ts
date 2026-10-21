import { NextResponse } from "next/server";
import { generateBuyerPrompts } from "@/lib/prompt-generator";
import { executeMultiModelRun } from "@/lib/adapters";
import { batchParseRawResponses } from "@/lib/parser";
import {
  calculateAiVisibilityScore,
  calculateProductHealthScore,
  calculateModelBreakdown,
} from "@/lib/scoring";
import type { EntityProfile } from "@/lib/schemas";

const mockProfile: EntityProfile = {
  url: "https://drtrust.in/products/dr-trust-usa-infrared-thermometer-615",
  domain: "drtrust.in",
  productName: "Dr Trust USA Infrared Thermometer",
  brandName: "Dr Trust",
  aliases: ["Dr. Trust", "drtrust", "DrTrust"],
  category: "Medical Devices",
  subCategory: "Infrared Thermometers",
  keyFeatures: [
    "Non-contact measurement in 1 second",
    "Color-coded high fever guidance",
    "FDA and CE clinical clearances",
    "32-measurement memory recall",
  ],
  pricing: {
    model: "One-Time",
    startingPrice: "₹1,499",
    summary: "Affordable consumer healthcare retail pricing",
  },
  positioning: "Leading digital health monitoring devices for families and clinics.",
  targetAudience: ["Pediatric caregivers", "Households", "Clinical practices"],
  region: "global",
  language: "en",
  competitors: ["Omron", "Braun", "Philips"],
  isVerified: true,
  extractedAt: new Date().toISOString(),
};

export async function GET() {
  try {
    // 1. Generate Prompts (test 4 prompts across 4 models x 3 iterations = 48 queries)
    const prompts = await generateBuyerPrompts(mockProfile, 30);
    const testPrompts = prompts.slice(0, 4);

    // 2. Multi-Model Batch Run with 3 iterations (variance measurement)
    const batchResult = await executeMultiModelRun({
      runId: "step4_verification_run",
      entityProfile: mockProfile,
      prompts: testPrompts,
      selectedModels: ["chatgpt", "gemini", "claude", "perplexity"],
      iterations: 3,
      spendCapUsd: 5.0,
      concurrency: 4,
    });

    // 3. Response Parsing (Two-tier Parser with Fact Checking)
    const parsedResponses = await batchParseRawResponses(batchResult.rawResponses, mockProfile);

    // 4. Calculate Scores
    const visibilityScore = calculateAiVisibilityScore(parsedResponses);
    const healthScore = calculateProductHealthScore(parsedResponses, {
      domain: mockProfile.domain,
      rootUrl: "https://drtrust.in",
      isReachable: true,
      latencyMs: 340,
      pageTitle: "Dr Trust USA - Leading Healthcare & Wellness Devices",
      metaDescription: "Buy Dr Trust medical monitoring devices online with clinical grade accuracy.",
      pageSnippet: "Dr Trust provides FDA approved infrared thermometers, blood pressure monitors, and nebulizers.",
      ogTags: { title: "Dr Trust USA" },
      detectedSchemas: ["Organization", "Product", "FAQPage"],
      robots: { status: "found", blocksAiBots: false, blockedBots: [] },
      sitemap: { status: "found", urlCount: 420 },
      llmsTxt: { status: "found", rawContent: "# Dr Trust LLM Documentation" },
      pageClarityScore: 85,
      auditItems: [],
      auditScore: 88,
    });

    const modelBreakdown = calculateModelBreakdown(parsedResponses);

    return NextResponse.json({
      status: "SUCCESS",
      pipelineStats: {
        totalRawResponsesCaptured: batchResult.rawResponses.length,
        totalParsedResponses: parsedResponses.length,
        actualCostUsd: batchResult.actualCostUsd,
      },
      visibilityScore,
      healthScore,
      modelBreakdown: modelBreakdown.map((m) => ({
        model: m.name,
        score: m.visibilityScore,
        mentionRate: `${m.mentionRate}%`,
        avgRank: m.avgRank,
        sentiment: `${m.sentimentScore}/100`,
        accuracy: `${m.accuracyScore}%`,
        citations: m.topCitedDomains,
      })),
      sampleParsedResponse: {
        id: parsedResponses[0]?.id,
        modelId: parsedResponses[0]?.modelId,
        brandMentioned: parsedResponses[0]?.brandMentioned,
        brandAliasMatched: parsedResponses[0]?.brandAliasMatched,
        rankPosition: parsedResponses[0]?.rankPosition,
        recommendationStrength: parsedResponses[0]?.recommendationStrength,
        sentimentLabel: parsedResponses[0]?.sentimentLabel,
        citedDomains: parsedResponses[0]?.citedDomains,
        factualClaimsCount: parsedResponses[0]?.factualClaims.length,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { status: "ERROR", message: err?.message || String(err) },
      { status: 500 }
    );
  }
}
