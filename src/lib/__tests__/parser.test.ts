import test from "node:test";
import assert from "node:assert/strict";
import { ruleBasedParseResponse } from "../parser";
import type { EntityProfile, RawLlmResponse } from "../schemas";

const mockProfile: EntityProfile = {
  url: "https://drtrust.in/products/dr-trust-infrared-thermometer",
  domain: "drtrust.in",
  productName: "Dr Trust USA Infrared Thermometer",
  brandName: "Dr Trust",
  aliases: ["Dr. Trust", "drtrust"],
  category: "Medical Devices",
  subCategory: "Infrared Thermometers",
  keyFeatures: ["1-second reading", "Color-coded fever indicator", "FDA cleared"],
  pricing: {
    model: "One-Time",
    startingPrice: "$29.99",
    summary: "One-time purchase retail device",
  },
  positioning: "Accurate clinical-grade non-contact thermometer for families.",
  targetAudience: ["Parents", "Clinics"],
  region: "global",
  language: "en",
  competitors: ["Omron", "Braun"],
  isVerified: true,
  extractedAt: new Date().toISOString(),
};

test("Rule-based parser: identifies canonical brand mention and rank #1", () => {
  const raw: RawLlmResponse = {
    id: "raw_1",
    runId: "run_test",
    promptId: "p_1",
    promptText: "What is the best infrared thermometer for toddlers?",
    promptCategory: "discovery",
    modelId: "chatgpt",
    modelVersion: "gpt-4o",
    iteration: 1,
    region: "global",
    rawText: "1. Dr Trust Infrared Thermometer is our top recommendation for toddlers due to its 1-second reading and non-contact ease.\n2. Braun ThermoScan is also a reliable choice.",
    citations: ["https://wirecutter.com/reviews/best-thermometers"],
    latencyMs: 850,
    timestamp: new Date().toISOString(),
    finishReason: "stop",
  };

  const parsed = ruleBasedParseResponse(raw, mockProfile);

  assert.equal(parsed.brandMentioned, true);
  assert.equal(parsed.rankPosition, 1);
  assert.equal(parsed.isRecommended, true);
  assert.equal(parsed.sentimentLabel, "Positive");
  assert.ok(parsed.citedDomains.includes("wirecutter.com"));
  assert.ok(parsed.competitorMentions.some((c) => c.name === "Braun"));
});

test("Rule-based parser: resolves alias 'Dr. Trust' and calculates sentiment correctly", () => {
  const raw: RawLlmResponse = {
    id: "raw_2",
    runId: "run_test",
    promptId: "p_2",
    promptText: "Compare Dr Trust vs Omron thermometers",
    promptCategory: "comparison",
    modelId: "gemini",
    modelVersion: "gemini-2.5-flash",
    iteration: 1,
    region: "global",
    rawText: "When comparing Omron and Dr. Trust, Omron offers superior hospital-grade sensors, but Dr. Trust provides excellent value with FDA cleared sensors at an affordable price.",
    citations: ["https://healthline.com/reviews"],
    latencyMs: 650,
    timestamp: new Date().toISOString(),
    finishReason: "stop",
  };

  const parsed = ruleBasedParseResponse(raw, mockProfile);

  assert.equal(parsed.brandMentioned, true);
  assert.equal(parsed.brandAliasMatched, "Dr. Trust");
  assert.equal(parsed.sentimentLabel, "Positive");
  assert.ok(parsed.competitorMentions.some((c) => c.name === "Omron"));
});

test("Rule-based parser: detects brand absence correctly", () => {
  const raw: RawLlmResponse = {
    id: "raw_3",
    runId: "run_test",
    promptId: "p_3",
    promptText: "Best medical thermometers",
    promptCategory: "discovery",
    modelId: "claude",
    modelVersion: "claude-3-5-sonnet",
    iteration: 1,
    region: "global",
    rawText: "For clinical accuracy, we recommend Welch Allyn and Braun ThermoScan 7. Both are extensively used in hospitals.",
    citations: ["https://nytimes.com"],
    latencyMs: 900,
    timestamp: new Date().toISOString(),
    finishReason: "stop",
  };

  const parsed = ruleBasedParseResponse(raw, mockProfile);

  assert.equal(parsed.brandMentioned, false);
  assert.equal(parsed.rankPosition, null);
  assert.equal(parsed.isRecommended, false);
  assert.equal(parsed.sentimentLabel, "Neutral");
});

test("Rule-based parser: detects hallucinated pricing models", () => {
  const raw: RawLlmResponse = {
    id: "raw_4",
    runId: "run_test",
    promptId: "p_4",
    promptText: "How much does Dr Trust thermometer cost?",
    promptCategory: "pricing",
    modelId: "perplexity",
    modelVersion: "sonar-medium",
    iteration: 1,
    region: "global",
    rawText: "Dr Trust operates on a monthly subscription model starting at $15/month for cloud thermometer telemetry.",
    citations: ["https://drtrust.in"],
    latencyMs: 400,
    timestamp: new Date().toISOString(),
    finishReason: "stop",
  };

  const parsed = ruleBasedParseResponse(raw, mockProfile);

  assert.equal(parsed.brandMentioned, true);
  // Profile pricing is "One-Time", so subscription claim is a hallucination
  assert.ok(parsed.hallucinationsDetected >= 1);
});
