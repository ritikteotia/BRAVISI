import { GeoRunResult } from "./schemas";

/**
 * Generates and triggers download of a comprehensive GEO CSV report
 */
export function exportGeoRunToCsv(result: GeoRunResult) {
  if (!result) return;

  const lines: string[] = [];

  // Helper to escape CSV cell
  const escapeCsv = (val: string | number | undefined | null) => {
    if (val === undefined || val === null) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  // Section 1: Executive Overview
  lines.push("=== GEO INTELLIGENCE EXECUTIVE OVERVIEW ===");
  lines.push(["Report Run ID", result.runId].map(escapeCsv).join(","));
  lines.push(["Timestamp", result.timestamp].map(escapeCsv).join(","));
  lines.push(["Brand Name", result.entityProfile.brandName].map(escapeCsv).join(","));
  lines.push(["Product Name", result.entityProfile.productName].map(escapeCsv).join(","));
  lines.push(["Product URL", result.entityProfile.url].map(escapeCsv).join(","));
  lines.push(["Category", result.entityProfile.category].map(escapeCsv).join(","));
  lines.push(["Positioning", result.entityProfile.positioning].map(escapeCsv).join(","));
  lines.push(["AI Visibility Score (0-100)", result.visibilityScore.overallScore].map(escapeCsv).join(","));
  lines.push(["Visibility Confidence", result.visibilityScore.confidenceLevel].map(escapeCsv).join(","));
  lines.push(["Product Health Score (0-100)", result.healthScore.overallScore].map(escapeCsv).join(","));
  lines.push(["Health Confidence", result.healthScore.confidenceLevel].map(escapeCsv).join(","));
  lines.push(["Total Prompts Analyzed", result.prompts.length].map(escapeCsv).join(","));
  lines.push(["Total LLM Responses Parsed", result.parsedResponses.length].map(escapeCsv).join(","));
  lines.push(["Estimated Run Cost ($)", result.costEstimate?.actualCostUsd.toFixed(4) || "0.0000"].map(escapeCsv).join(","));
  lines.push("");

  // Section 2: Model Performance Breakdown
  lines.push("=== LLM MODEL PERFORMANCE BREAKDOWN ===");
  lines.push([
    "Model ID",
    "Display Name",
    "Mention Rate (%)",
    "Visibility Score (%)",
    "Recommendation Rate (%)",
    "Sentiment Score (-1 to 1)",
    "Accuracy Score (%)",
    "Average Rank Position",
    "Total Queries Evaluated",
  ].map(escapeCsv).join(","));

  result.modelBreakdown.forEach((m) => {
    lines.push([
      m.modelId,
      m.name,
      m.mentionRate.toFixed(1),
      m.visibilityScore.toFixed(1),
      m.recommendationRate.toFixed(1),
      m.sentimentScore.toFixed(2),
      m.accuracyScore.toFixed(1),
      m.avgRank !== null ? m.avgRank.toFixed(1) : "N/A",
      m.totalQueriesEvaluated,
    ].map(escapeCsv).join(","));
  });
  lines.push("");

  // Section 3: Prompts & Visibility Explorer
  lines.push("=== BUYER PROMPT INTELLIGENCE EXPLORER ===");
  lines.push([
    "Prompt ID",
    "Category / Intent",
    "Buyer Intent Level",
    "Prompt Text",
    "ChatGPT Status",
    "Gemini Status",
    "Claude Status",
    "Perplexity Status",
    "Top Cited Domains",
  ].map(escapeCsv).join(","));

  result.prompts.forEach((p) => {
    const responsesForPrompt = result.parsedResponses.filter((r) => r.promptId === p.id);
    const getMentionStatus = (model: string) => {
      const match = responsesForPrompt.find((r) => r.modelId === model);
      if (!match) return "Not Queried";
      return match.brandMentioned ? `Rank #${match.rankPosition || 1}` : "Missed";
    };

    const allDomains = Array.from(new Set(responsesForPrompt.flatMap((r) => r.citedDomains))).slice(0, 5).join("; ");

    lines.push([
      p.id,
      p.category,
      p.intent,
      p.text,
      getMentionStatus("chatgpt"),
      getMentionStatus("gemini"),
      getMentionStatus("claude"),
      getMentionStatus("perplexity"),
      allDomains,
    ].map(escapeCsv).join(","));
  });
  lines.push("");

  // Section 4: Competitor Intelligence
  lines.push("=== COMPETITOR SHARE OF VOICE & HEAD-TO-HEAD ===");
  lines.push([
    "Competitor Name",
    "Share of Voice (%)",
    "Head-to-Head Win Rate vs Target (%)",
    "Direct Matches",
    "Average Rank",
    "Sentiment Score",
  ].map(escapeCsv).join(","));

  result.competitors.forEach((c) => {
    lines.push([
      c.name,
      c.shareOfVoice.toFixed(1),
      c.headToHeadWinRate.toFixed(1),
      c.headToHeadMatches,
      c.averageRank !== null ? c.averageRank.toFixed(1) : "N/A",
      c.sentimentScore.toFixed(2),
    ].map(escapeCsv).join(","));
  });
  lines.push("");

  // Section 5: Prioritized Actions Backlog
  lines.push("=== PRIORITIZED EVIDENCE-BACKED ACTIONS ===");
  lines.push([
    "Action ID",
    "Category",
    "Priority Score (1-10)",
    "Expected Impact",
    "Effort",
    "Action Title",
    "Description",
    "Direct Quote Evidence",
  ].map(escapeCsv).join(","));

  result.actions.forEach((a) => {
    lines.push([
      a.id,
      a.category,
      a.priorityScore,
      a.expectedImpact,
      a.effort,
      a.title,
      a.description,
      a.evidenceQuotes[0]?.quote || "",
    ].map(escapeCsv).join(","));
  });

  const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent(lines.join("\n"));
  const link = document.createElement("a");
  link.setAttribute("href", csvContent);
  const safeBrand = result.entityProfile.brandName.toLowerCase().replace(/[^a-z0-9]/g, "_");
  link.setAttribute("download", `geo-audit-${safeBrand}-${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Triggers native browser print dialog for PDF export
 */
export function exportGeoRunToPdf() {
  window.print();
}
