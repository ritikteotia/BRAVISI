import { NextRequest, NextResponse } from "next/server";
import { runCompleteGeoPipeline } from "@/lib/geo-pipeline";
import { evaluateAndTriggerAlerts } from "@/lib/alerts";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    // Verify secret if configured in production
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      targetUrl,
      brandName,
      productName,
      category,
      region = "global",
      competitors = [],
      previousScore,
      scoreDropThreshold = 5,
      webhookUrl,
      email,
    } = body;

    if (!targetUrl) {
      return NextResponse.json({ error: "targetUrl is required" }, { status: 400 });
    }

    // Execute scheduled audit run
    const result = await runCompleteGeoPipeline({
      targetUrl,
      brandName,
      productName,
      category,
      region,
      competitors,
      selectedModels: ["chatgpt", "gemini", "claude", "perplexity"],
      iterations: 3,
      spendCapUsd: 10.0,
    });

    // Check alert trigger conditions
    let alertInfo = { alertTriggered: false };
    if (previousScore !== undefined) {
      alertInfo = await evaluateAndTriggerAlerts({
        currentResult: result,
        previousScore: Number(previousScore),
        scoreDropThreshold: Number(scoreDropThreshold),
        webhookUrl,
        email,
      });
    }

    return NextResponse.json({
      success: true,
      runId: result.runId,
      brandName: result.entityProfile.brandName,
      currentVisibilityScore: result.visibilityScore.overallScore,
      currentHealthScore: result.healthScore.overallScore,
      previousScore,
      scoreDelta: previousScore !== undefined ? result.visibilityScore.overallScore - Number(previousScore) : null,
      alert: alertInfo,
      actionsCount: result.actions.length,
      timestamp: result.timestamp,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Scheduled audit failed" },
      { status: 500 }
    );
  }
}
