"use server";

import { runCompleteGeoPipeline, type GeoRunInput } from "@/lib/geo-pipeline";
import { generateBuyerPrompts } from "@/lib/prompt-generator";
import type { GeoRunResult, EntityProfile, BuyerPrompt } from "@/lib/schemas";

export async function executeGeoAuditAction(input: GeoRunInput): Promise<GeoRunResult> {
  if (!input.targetUrl || !input.targetUrl.trim()) {
    throw new Error("Target product URL is required.");
  }
  return runCompleteGeoPipeline(input);
}

export async function generatePromptsAction(
  profile: EntityProfile,
  count: number = 36
): Promise<BuyerPrompt[]> {
  if (!profile || !profile.brandName) {
    throw new Error("Valid Entity Profile is required to generate prompts.");
  }
  return generateBuyerPrompts(profile, count);
}

export async function loadSampleGeoAuditAction(): Promise<GeoRunResult> {
  return runCompleteGeoPipeline({
    targetUrl: "https://drtrust.in/products/dr-trust-infrared-thermometer",
    brandName: "Dr Trust",
    productName: "Dr Trust Infrared Forehead Thermometer",
    category: "Infrared Thermometers & Digital Health",
    region: "in",
    language: "en",
    competitors: ["Omron", "Braun", "Beurer"],
    selectedModels: ["chatgpt", "gemini", "claude", "perplexity"],
    iterations: 3,
    spendCapUsd: 10.0,
  });
}
