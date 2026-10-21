import { NextRequest, NextResponse } from "next/server";
import { dispatchScoreAlert, type AlertNotificationPayload } from "@/lib/alerts";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { webhookUrl, payload } = body as {
      webhookUrl: string;
      payload?: Partial<AlertNotificationPayload>;
    };

    if (!webhookUrl) {
      return NextResponse.json(
        { error: "webhookUrl is required" },
        { status: 400 }
      );
    }

    const testPayload: AlertNotificationPayload = {
      brandName: payload?.brandName || "Acme Medical",
      productName: payload?.productName || "Acme Smart Sensor",
      runId: payload?.runId || `test_${Date.now()}`,
      previousScore: payload?.previousScore ?? 78,
      currentScore: payload?.currentScore ?? 69,
      scoreDelta: (payload?.currentScore ?? 69) - (payload?.previousScore ?? 78),
      threshold: payload?.threshold ?? 5,
      timestamp: new Date().toISOString(),
      topActionRecommendation:
        payload?.topActionRecommendation ||
        "Win citation share: Publish Clinical Accuracy comparison vs Omron with Schema.org MedicalDevice markup.",
    };

    const result = await dispatchScoreAlert(webhookUrl, testPayload);

    return NextResponse.json({
      success: result.webhookSuccess,
      statusCode: result.webhookStatusCode,
      error: result.error,
      payload: testPayload,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
