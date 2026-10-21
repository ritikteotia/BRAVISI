import test from "node:test";
import assert from "node:assert/strict";
import { analyzeCompetitorIntelligence } from "../competitors";
import { generateEvidenceBackedActions } from "../actions-engine";
import { calculateAiVisibilityScore, calculateProductHealthScore } from "../scoring";
import type { EntityProfile, ParsedLlmResponse, RawLlmResponse } from "../schemas";

const testProfile: EntityProfile = {
  url: "https://drtrust.in/products/dr-trust-infrared-thermometer",
  domain: "drtrust.in",
  productName: "Dr Trust Infrared Forehead Thermometer",
  brandName: "Dr Trust",
  aliases: ["Dr. Trust"],
  category: "Infrared Thermometers",
  keyFeatures: ["1-second reading", "Fever guidance", "FDA cleared"],
  pricing: { model: "One-Time", startingPrice: "₹1,499", summary: "Consumer device" },
  positioning: "Leading digital health monitoring devices for families.",
  targetAudience: ["Parents", "Clinics"],
  region: "in",
  language: "en",
  competitors: ["Omron", "Braun"],
  isVerified: true,
  extractedAt: new Date().toISOString(),
};

const mockRawResponses: RawLlmResponse[] = [
  {
    id: "raw_1",
    runId: "run_test",
    promptId: "p_1",
    promptText: "Best infrared thermometer for pediatric clinics",
    promptCategory: "discovery",
    modelId: "chatgpt",
    modelVersion: "gpt-4o",
    iteration: 1,
    region: "in",
    rawText: "Omron Healthcare dominates hospital clinical settings due to certified sensor precision. Dr Trust is a fast budget option.",
    citations: ["https://wirecutter.com"],
    latencyMs: 700,
    timestamp: new Date().toISOString(),
    finishReason: "stop",
  },
  {
    id: "raw_2",
    runId: "run_test",
    promptId: "p_2",
    promptText: "Which brand has better accuracy: Omron or Braun?",
    promptCategory: "comparison",
    modelId: "gemini",
    modelVersion: "gemini-2.5-flash",
    iteration: 1,
    region: "in",
    rawText: "Between Braun and Omron, Braun ThermoScan offers the best pre-warmed tip accuracy. Omron is favored for blood pressure.",
    citations: ["https://nytimes.com"],
    latencyMs: 500,
    timestamp: new Date().toISOString(),
    finishReason: "stop",
  },
];

const mockParsedResponses: ParsedLlmResponse[] = [
  {
    id: "parsed_1",
    rawResponseId: "raw_1",
    promptId: "p_1",
    promptText: "Best infrared thermometer for pediatric clinics",
    promptCategory: "discovery",
    modelId: "chatgpt",
    iteration: 1,
    brandMentioned: true,
    brandAliasMatched: "Dr Trust",
    rankPosition: 2,
    isRecommended: true,
    recommendationStrength: "alternative",
    sentimentScore: 0.4,
    sentimentLabel: "Positive",
    citedDomains: ["wirecutter.com"],
    competitorMentions: [{ name: "Omron", rankPosition: 1, isRecommended: true }],
    factualClaims: [{ claim: "Fast budget option", isAccurate: true, hallucinationType: "none" }],
    hallucinationsDetected: 0,
  },
  {
    id: "parsed_2",
    rawResponseId: "raw_2",
    promptId: "p_2",
    promptText: "Which brand has better accuracy: Omron or Braun?",
    promptCategory: "comparison",
    modelId: "gemini",
    iteration: 1,
    brandMentioned: false,
    brandAliasMatched: null,
    rankPosition: null,
    isRecommended: false,
    recommendationStrength: "none",
    sentimentScore: 0,
    sentimentLabel: "Neutral",
    citedDomains: ["nytimes.com"],
    competitorMentions: [
      { name: "Braun", rankPosition: 1, isRecommended: true },
      { name: "Omron", rankPosition: 2, isRecommended: true },
    ],
    factualClaims: [],
    hallucinationsDetected: 0,
  },
];

test("Competitor Analysis: calculates share of voice and gap prompts", () => {
  const compResults = analyzeCompetitorIntelligence(
    mockParsedResponses,
    mockRawResponses,
    testProfile
  );

  assert.ok(compResults.length >= 2, "Must benchmark user supplied competitors");
  const omron = compResults.find((c) => c.name === "Omron");
  assert.ok(omron, "Omron must be present in competitor benchmarks");
  assert.ok(omron.shareOfVoice > 0, "Omron must have positive share of voice");
  // Prompt 2 mentions Omron and Braun, but not Dr Trust, so it is a gap prompt
  assert.ok(omron.gapPrompts.some((p) => p.promptId === "p_2"));
});

test("Actions Engine: generates at least 5 evidence-backed actions linking to quotes", () => {
  const compResults = analyzeCompetitorIntelligence(
    mockParsedResponses,
    mockRawResponses,
    testProfile
  );
  const visibilityScore = calculateAiVisibilityScore(mockParsedResponses);
  const healthScore = calculateProductHealthScore(mockParsedResponses);

  const actions = generateEvidenceBackedActions({
    profile: testProfile,
    parsedResponses: mockParsedResponses,
    rawResponses: mockRawResponses,
    competitors: compResults,
    healthScore,
    visibilityScore,
  });

  // Definition of done requirement: at least 5 evidence-backed actions
  assert.ok(
    actions.length >= 5,
    `Must generate at least 5 evidence backed actions, got ${actions.length}`
  );

  for (const action of actions) {
    assert.ok(action.id);
    assert.ok(action.title);
    assert.ok(action.description);
    assert.ok(action.howToImplement);
    assert.ok(["High", "Medium", "Low"].includes(action.expectedImpact));
    assert.ok(["Hours", "Days", "Weeks"].includes(action.effort));
    assert.ok(action.priorityScore >= 1 && action.priorityScore <= 10);
    assert.ok(action.evidenceQuotes.length > 0, "Action must have direct evidence quote");
    assert.ok(action.evidenceQuotes[0].quote.length > 0);
  }
});
