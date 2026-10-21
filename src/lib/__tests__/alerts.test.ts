import test from "node:test";
import assert from "node:assert/strict";
import {
  formatSlackAlertPayload,
  dispatchScoreAlert,
  evaluateAndTriggerAlerts,
} from "../alerts";
import type { GeoRunResult } from "../schemas";

test("formatSlackAlertPayload: formats Slack mrkdwn blocks with score delta", () => {
  const payload = {
    brandName: "Dr Trust",
    productName: "Infrared Thermometer",
    runId: "run_123",
    previousScore: 82,
    currentScore: 71,
    scoreDelta: -11,
    threshold: 5,
    timestamp: new Date().toISOString(),
    topActionRecommendation: "Add schema markup to win back citation share.",
  };

  const formatted = formatSlackAlertPayload(payload);

  assert.ok(formatted.text.includes("Dr Trust"));
  assert.ok(formatted.text.includes("11 points"));
  const sectionBlock = formatted.blocks[1] as { fields?: Array<{ text: string }> };
  assert.ok(sectionBlock?.fields?.some((f) => f.text.includes("Dr Trust")));
});

test("dispatchScoreAlert: handles missing webhook without crashing", async () => {
  const result = await dispatchScoreAlert("", {
    brandName: "Acme",
    productName: "Acme Product",
    runId: "run_test",
    previousScore: 80,
    currentScore: 70,
    scoreDelta: -10,
    threshold: 5,
    timestamp: new Date().toISOString(),
  });

  assert.equal(result.webhookSuccess, false);
  assert.equal(result.simulated, true);
});

test("evaluateAndTriggerAlerts: triggers alert when score drop exceeds threshold", async () => {
  const mockResult = {
    runId: "run_test",
    timestamp: new Date().toISOString(),
    entityProfile: {
      brandName: "Dr Trust",
      productName: "Infrared Thermometer",
    },
    visibilityScore: { overallScore: 68 },
    actions: [{ title: "Fix schema markup" }],
  } as unknown as GeoRunResult;

  // Previous was 80, current is 68 -> drop of 12 points, threshold is 5
  const evalResult = await evaluateAndTriggerAlerts({
    currentResult: mockResult,
    previousScore: 80,
    scoreDropThreshold: 5,
    webhookUrl: "", // missing webhook so it simulates dispatch
  });

  assert.equal(evalResult.alertTriggered, true);
  assert.ok(evalResult.dispatchResult);
});

test("evaluateAndTriggerAlerts: does not trigger when score improves or drop is under threshold", async () => {
  const mockResult = {
    runId: "run_test",
    timestamp: new Date().toISOString(),
    entityProfile: {
      brandName: "Dr Trust",
      productName: "Infrared Thermometer",
    },
    visibilityScore: { overallScore: 84 },
    actions: [],
  } as unknown as GeoRunResult;

  // Previous was 80, current is 84 -> improved by 4 points
  const evalResult = await evaluateAndTriggerAlerts({
    currentResult: mockResult,
    previousScore: 80,
    scoreDropThreshold: 5,
  });

  assert.equal(evalResult.alertTriggered, false);
});
