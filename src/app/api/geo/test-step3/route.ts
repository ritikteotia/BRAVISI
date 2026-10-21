import { NextResponse } from "next/server";
import { generateBuyerPrompts } from "@/lib/prompt-generator";
import {
  getAllAdapters,
  estimateTotalRunCost,
  executeMultiModelRun,
} from "@/lib/adapters";
import type { EntityProfile } from "@/lib/schemas";

const mockProfile: EntityProfile = {
  url: "https://drtrust.in/products/dr-trust-usa-infrared-thermometer-615",
  domain: "drtrust.in",
  productName: "Dr Trust USA Infrared Thermometer",
  brandName: "Dr Trust",
  aliases: ["Dr. Trust", "drtrust"],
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
    // 1. Generate Prompts
    const prompts = await generateBuyerPrompts(mockProfile, 36);

    const categoryCounts: Record<string, number> = {};
    prompts.forEach((p) => {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    });

    // 2. Adapters & Cost Estimation
    const adapters = getAllAdapters();
    const costEstimate = estimateTotalRunCost(
      ["chatgpt", "gemini", "claude", "perplexity"],
      prompts.length,
      3
    );

    // 3. Batch Run 2 prompts x 2 models x 3 iterations = 12 queries to measure variance
    const miniPrompts = prompts.slice(0, 2);
    const runResult = await executeMultiModelRun({
      runId: "step3_test_run",
      entityProfile: mockProfile,
      prompts: miniPrompts,
      selectedModels: ["chatgpt", "gemini"],
      iterations: 3,
      spendCapUsd: 5.0,
      concurrency: 4,
    });

    return NextResponse.json({
      status: "SUCCESS",
      promptCount: prompts.length,
      categoryDistribution: categoryCounts,
      registeredAdapters: adapters.map((a) => ({
        modelId: a.modelId,
        name: a.modelName,
        provider: a.provider,
        isConfigured: a.isConfigured(),
      })),
      costEstimate,
      samplePrompts: {
        discovery: prompts.find((p) => p.category === "discovery")?.text,
        comparison: prompts.find((p) => p.category === "comparison")?.text,
        alternatives: prompts.find((p) => p.category === "alternatives")?.text,
        pricing: prompts.find((p) => p.category === "pricing")?.text,
        trust: prompts.find((p) => p.category === "trust")?.text,
      },
      batchRunMetrics: {
        totalQueriesExecuted: runResult.totalQueriesExecuted,
        actualCostUsd: runResult.actualCostUsd,
        sampleRawResponse: {
          id: runResult.rawResponses[0]?.id,
          modelId: runResult.rawResponses[0]?.modelId,
          iteration: runResult.rawResponses[0]?.iteration,
          latencyMs: runResult.rawResponses[0]?.latencyMs,
          citations: runResult.rawResponses[0]?.citations,
          snippet: runResult.rawResponses[0]?.rawText.slice(0, 150) + "...",
        },
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { status: "ERROR", message: error?.message || String(error) },
      { status: 500 }
    );
  }
}
