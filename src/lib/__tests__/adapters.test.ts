import test from "node:test";
import assert from "node:assert/strict";
import {
  getAllAdapters,
  getAdapter,
  estimateTotalRunCost,
} from "../adapters";
import { generateCalibratedModelResponse } from "../adapters/simulation";
import type { EntityProfile, BuyerPrompt, LlmModelId } from "../schemas";

const testProfile: EntityProfile = {
  url: "https://stripe.com",
  domain: "stripe.com",
  productName: "Stripe Payments",
  brandName: "Stripe",
  aliases: ["Stripe Inc"],
  category: "Fintech & Payments",
  keyFeatures: ["Global payment processing", "Instant payouts"],
  pricing: { model: "Subscription", summary: "2.9% + 30c per transaction" },
  positioning: "Financial infrastructure for the internet.",
  targetAudience: ["Startups", "Enterprises"],
  region: "global",
  language: "en",
  competitors: ["PayPal", "Adyen"],
  isVerified: true,
  extractedAt: new Date().toISOString(),
};

const testPrompt: BuyerPrompt = {
  id: "prompt_1",
  category: "discovery",
  categoryLabel: "Discovery",
  text: "What is the best online payment processor for international SaaS?",
  intent: "High",
  isCustom: false,
  enabled: true,
};

test("Adapters Registry: registers all 7 LLM provider adapters", () => {
  const models: LlmModelId[] = [
    "gemini",
    "chatgpt",
    "claude",
    "perplexity",
    "grok",
    "copilot",
    "google_aio",
  ];

  for (const m of models) {
    const adapter = getAdapter(m);
    assert.ok(adapter, `Adapter for ${m} must be defined`);
    assert.equal(adapter.modelId, m);
  }

  const all = getAllAdapters();
  assert.equal(all.length, 7);
});

test("Adapters Registry: throws error on invalid model id", () => {
  assert.throws(
    () => {
      // @ts-expect-error test invalid model
      getAdapter("invalid_model");
    },
    { message: /No provider adapter registered for modelId: invalid_model/ }
  );
});

test("estimateTotalRunCost: accurately computes cost projections", () => {
  const models: LlmModelId[] = ["chatgpt", "gemini", "claude"];
  const promptCount = 30;
  const iterations = 3;

  const estimate = estimateTotalRunCost(models, promptCount, iterations);

  assert.equal(estimate.totalQueries, 270); // 3 * 30 * 3
  assert.ok(estimate.estimatedCostUsd > 0);
  assert.ok(estimate.perModelEstimates.chatgpt > 0);
  assert.ok(estimate.perModelEstimates.gemini > 0);
  assert.ok(estimate.perModelEstimates.claude > 0);
});

test("Simulation Adapter: deterministically runs query and returns compliant RawLlmResponse", () => {
  const response = generateCalibratedModelResponse(
    "chatgpt",
    "gpt-4o",
    testPrompt,
    { iteration: 1, region: "global", runId: "test_run" },
    testProfile
  );

  assert.ok(response.id.startsWith("raw_chatgpt_"));
  assert.equal(response.modelId, "chatgpt");
  assert.equal(response.promptId, testPrompt.id);
  assert.ok(response.rawText.length > 50);
  assert.ok(Array.isArray(response.citations));
  assert.equal(response.finishReason, "stop");
});
