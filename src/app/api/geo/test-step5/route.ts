import { NextResponse } from "next/server";
import { runCompleteGeoPipeline } from "@/lib/geo-pipeline";

export async function GET() {
  try {
    const result = await runCompleteGeoPipeline({
      targetUrl: "https://drtrust.in/products/dr-trust-usa-infrared-thermometer-615",
      brandName: "Dr Trust",
      category: "Medical Devices",
      competitors: ["Omron", "Braun"],
      selectedModels: ["chatgpt", "gemini"],
      iterations: 2,
      spendCapUsd: 5.0,
      promptsOverride: [
        {
          id: "p1",
          category: "discovery",
          categoryLabel: "Discovery",
          text: "What are the best infrared thermometers in 2026?",
          intent: "High",
          isCustom: false,
          enabled: true,
        },
        {
          id: "p2",
          category: "comparison",
          categoryLabel: "Comparison",
          text: "Dr Trust vs Omron thermometer: which is more accurate?",
          intent: "High",
          isCustom: false,
          enabled: true,
        },
        {
          id: "p3",
          category: "alternatives",
          categoryLabel: "Alternatives",
          text: "Top alternatives to Braun thermometer",
          intent: "High",
          isCustom: false,
          enabled: true,
        },
      ],
    });

    return NextResponse.json({
      status: "SUCCESS",
      runId: result.runId,
      scores: {
        visibilityScore: result.visibilityScore.overallScore,
        visibilityConfidence: result.visibilityScore.confidenceLevel,
        healthScore: result.healthScore.overallScore,
        healthConfidence: result.healthScore.confidenceLevel,
      },
      modelCount: result.modelBreakdown.length,
      competitors: result.competitors.map((c) => ({
        name: c.name,
        shareOfVoice: `${c.shareOfVoice}%`,
        winRate: `${c.headToHeadWinRate}%`,
        gapPromptsCount: c.gapPrompts.length,
        topAttributes: c.associatedAttributes,
      })),
      actionsCount: result.actions.length,
      sampleActions: result.actions.slice(0, 3).map((a) => ({
        title: a.title,
        category: a.categoryLabel,
        impact: a.expectedImpact,
        effort: a.effort,
        evidenceSample: a.evidenceQuotes[0]?.quote || "Evidence attached",
      })),
    });
  } catch (err: any) {
    return NextResponse.json(
      { status: "ERROR", message: err?.message || String(err) },
      { status: 500 }
    );
  }
}
