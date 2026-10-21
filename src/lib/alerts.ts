import type { GeoRunResult } from "./schemas";

export interface AlertNotificationPayload {
  brandName: string;
  productName: string;
  runId: string;
  previousScore: number;
  currentScore: number;
  scoreDelta: number;
  threshold: number;
  timestamp: string;
  reportUrl?: string;
  topActionRecommendation?: string;
}

export interface DispatchResult {
  webhookSuccess: boolean;
  webhookStatusCode?: number;
  error?: string;
  simulated?: boolean;
}

/**
 * Format payload for Slack incoming webhook format
 */
export function formatSlackAlertPayload(payload: AlertNotificationPayload) {
  return {
    text: `⚠️ *GEO Visibility Alert: ${payload.brandName} dropped by ${Math.abs(payload.scoreDelta)} points*`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `🚨 GEO AI Visibility Score Drop Alert`,
          emoji: true,
        },
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Brand:*\n${payload.brandName}`,
          },
          {
            type: "mrkdwn",
            text: `*Product:*\n${payload.productName}`,
          },
          {
            type: "mrkdwn",
            text: `*Previous Score:*\n${payload.previousScore} / 100`,
          },
          {
            type: "mrkdwn",
            text: `*Current Score:*\n*${payload.currentScore} / 100* (🔻 ${Math.abs(payload.scoreDelta)} pts)`,
          },
        ],
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: payload.topActionRecommendation
            ? `*Top Recommended Action:*\n>${payload.topActionRecommendation}`
            : `*Notice:*\nScore drop exceeded your threshold of ${payload.threshold} points.`,
        },
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `Run ID: \`${payload.runId}\` • Evaluated at ${payload.timestamp}`,
          },
        ],
      },
    ],
  };
}

/**
 * Dispatches an automated score drop alert to a webhook endpoint (Slack, Discord, or generic)
 */
export async function dispatchScoreAlert(
  webhookUrl: string | undefined,
  payload: AlertNotificationPayload
): Promise<DispatchResult> {
  if (!webhookUrl || !webhookUrl.trim()) {
    return {
      webhookSuccess: false,
      error: "No webhook URL configured.",
      simulated: true,
    };
  }

  try {
    const isSlack = webhookUrl.includes("slack.com");
    const isDiscord = webhookUrl.includes("discord.com");

    let bodyData: any;
    if (isSlack) {
      bodyData = formatSlackAlertPayload(payload);
    } else if (isDiscord) {
      bodyData = {
        content: `🚨 **GEO Visibility Alert for ${payload.brandName}**\nScore dropped from **${payload.previousScore}** to **${payload.currentScore}** (🔻 ${Math.abs(payload.scoreDelta)} pts). Threshold: ${payload.threshold} pts.`,
        embeds: [
          {
            title: `${payload.brandName} GEO Visibility Audit`,
            description: payload.topActionRecommendation || "Prompt citation share dropped across evaluated LLM indexes.",
            color: 15158332, // Red
            fields: [
              { name: "Current Score", value: `${payload.currentScore}/100`, inline: true },
              { name: "Previous Score", value: `${payload.previousScore}/100`, inline: true },
              { name: "Run ID", value: payload.runId, inline: true },
            ],
            timestamp: payload.timestamp,
          },
        ],
      };
    } else {
      // Generic JSON Webhook
      bodyData = {
        event: "geo.score.drop_alert",
        ...payload,
      };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyData),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    return {
      webhookSuccess: res.ok,
      webhookStatusCode: res.status,
      error: res.ok ? undefined : `Webhook responded with status ${res.status}`,
    };
  } catch (err) {
    return {
      webhookSuccess: false,
      error: err instanceof Error ? err.message : "Failed to dispatch webhook.",
    };
  }
}

/**
 * Checks a new audit run against historical score and dispatches alert if threshold exceeded
 */
export async function evaluateAndTriggerAlerts(params: {
  currentResult: GeoRunResult;
  previousScore?: number;
  scoreDropThreshold?: number;
  webhookUrl?: string;
  email?: string;
}): Promise<{ alertTriggered: boolean; dispatchResult?: DispatchResult }> {
  const { currentResult, previousScore, scoreDropThreshold = 5, webhookUrl } = params;

  if (previousScore === undefined || previousScore === null) {
    return { alertTriggered: false };
  }

  const currentScore = currentResult.visibilityScore.overallScore;
  const scoreDelta = currentScore - previousScore;

  // Trigger if score dropped by more than threshold points (e.g. previous 80, current 72 -> delta -8)
  if (scoreDelta <= -scoreDropThreshold) {
    const payload: AlertNotificationPayload = {
      brandName: currentResult.entityProfile.brandName,
      productName: currentResult.entityProfile.productName,
      runId: currentResult.runId,
      previousScore,
      currentScore,
      scoreDelta,
      threshold: scoreDropThreshold,
      timestamp: currentResult.timestamp,
      topActionRecommendation: currentResult.actions[0]?.title,
    };

    const dispatchResult = await dispatchScoreAlert(webhookUrl, payload);
    return {
      alertTriggered: true,
      dispatchResult,
    };
  }

  return { alertTriggered: false };
}
