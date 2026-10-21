import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAiVisibilityScore,
  calculateProductHealthScore,
  calculateModelBreakdown,
  CURRENT_SCORING_VERSION,
} from "../scoring";
import type { ParsedLlmResponse } from "../schemas";

function createMockParsedResponse(overrides: Partial<ParsedLlmResponse> = {}): ParsedLlmResponse {
  return {
    id: `p_${Math.random()}`,
    rawResponseId: "raw_1",
    promptId: "prompt_1",
    promptText: "Best thermometer",
    promptCategory: "discovery",
    modelId: "chatgpt",
    iteration: 1,
    brandMentioned: true,
    brandAliasMatched: "Dr Trust",
    rankPosition: 1,
    isRecommended: true,
    recommendationStrength: "top_pick",
    sentimentScore: 0.8,
    sentimentLabel: "Positive",
    citedDomains: ["wirecutter.com", "nytimes.com"],
    competitorMentions: [{ name: "Braun", rankPosition: 2, isRecommended: true }],
    factualClaims: [{ claim: "1-second reading", isAccurate: true, hallucinationType: "none" }],
    hallucinationsDetected: 0,
    ...overrides,
  };
}

test("calculateAiVisibilityScore: returns zeros when given empty responses", () => {
  const result = calculateAiVisibilityScore([]);
  assert.equal(result.overallScore, 0);
  assert.equal(result.mentionRateScore, 0);
  assert.equal(result.confidenceLevel, "Low");
  assert.equal(result.scoringVersion, CURRENT_SCORING_VERSION);
});

test("calculateAiVisibilityScore: computes near-perfect score for unanimous top pick", () => {
  const responses: ParsedLlmResponse[] = [
    createMockParsedResponse({ modelId: "chatgpt", rankPosition: 1 }),
    createMockParsedResponse({ modelId: "gemini", rankPosition: 1 }),
    createMockParsedResponse({ modelId: "claude", rankPosition: 1 }),
    createMockParsedResponse({ modelId: "perplexity", rankPosition: 1 }),
  ];

  const result = calculateAiVisibilityScore(responses);

  assert.equal(result.mentionRateScore, 100);
  assert.equal(result.positionProminenceScore, 100);
  assert.ok(result.overallScore >= 90);
  assert.equal(result.confidenceLevel, "High");
});

test("calculateAiVisibilityScore: calculates lower score for unmentioned brand", () => {
  const responses: ParsedLlmResponse[] = [
    createMockParsedResponse({
      brandMentioned: false,
      rankPosition: null,
      isRecommended: false,
      recommendationStrength: "none",
      sentimentScore: 0,
      sentimentLabel: "Neutral",
      factualClaims: [],
    }),
    createMockParsedResponse({
      brandMentioned: false,
      rankPosition: null,
      isRecommended: false,
      recommendationStrength: "none",
      sentimentScore: 0,
      sentimentLabel: "Neutral",
      factualClaims: [],
    }),
  ];

  const result = calculateAiVisibilityScore(responses);

  assert.equal(result.overallScore, 0);
  assert.equal(result.mentionRateScore, 0);
  assert.equal(result.positionProminenceScore, 0);
});

test("calculateProductHealthScore: heavily penalizes hallucinations", () => {
  const cleanResponses: ParsedLlmResponse[] = [
    createMockParsedResponse({ hallucinationsDetected: 0 }),
    createMockParsedResponse({ hallucinationsDetected: 0 }),
  ];

  const hallucinatedResponses: ParsedLlmResponse[] = [
    createMockParsedResponse({ hallucinationsDetected: 4 }),
    createMockParsedResponse({ hallucinationsDetected: 5 }),
  ];

  const cleanHealth = calculateProductHealthScore(cleanResponses);
  const hallucinatedHealth = calculateProductHealthScore(hallucinatedResponses);

  assert.ok(
    cleanHealth.overallScore > hallucinatedHealth.overallScore,
    `Clean health (${cleanHealth.overallScore}) should exceed hallucinated health (${hallucinatedHealth.overallScore})`
  );
  assert.ok(hallucinatedHealth.hallucinationRate >= 50);
});

test("calculateModelBreakdown: breaks down performance per model accurately", () => {
  const responses: ParsedLlmResponse[] = [
    createMockParsedResponse({ modelId: "chatgpt", brandMentioned: true, rankPosition: 1 }),
    createMockParsedResponse({ modelId: "gemini", brandMentioned: false, rankPosition: null }),
  ];

  const breakdown = calculateModelBreakdown(responses);

  const chatgpt = breakdown.find((m) => m.modelId === "chatgpt");
  const gemini = breakdown.find((m) => m.modelId === "gemini");

  assert.ok(chatgpt);
  assert.ok(gemini);
  assert.equal(chatgpt.mentionRate, 100);
  assert.equal(gemini.mentionRate, 0);
});
