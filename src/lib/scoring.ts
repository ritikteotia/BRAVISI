import {
  type ParsedLlmResponse,
  type AiVisibilityScoreBreakdown,
  type ProductHealthScoreBreakdown,
  type ModelPerformance,
  type LlmModelId,
  MODEL_METADATA,
} from "./schemas";
import type { CrawlData } from "./crawler";

// ============================================================
// BRAVISI — Mathematical GEO Scoring Engines
// Version: geo_v1.0.0
// ============================================================

export const CURRENT_SCORING_VERSION = "geo_v1.0.0";

/**
 * Calculates standard deviation across an array of numbers.
 */
function calculateStdDev(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (values.length - 1);
  return Math.round(Math.sqrt(variance) * 10) / 10;
}

/**
 * High-authority domains for cited source quality weighting.
 */
const HIGH_AUTHORITY_DOMAINS = new Set([
  "nytimes.com",
  "wirecutter.com",
  "consumerreports.org",
  "ncbi.nlm.nih.gov",
  "fda.gov",
  "bloomberg.com",
  "forbes.com",
  "techcrunch.com",
  "cnet.com",
  "zdnet.com",
  "theverge.com",
  "g2.com",
  "trustpilot.com",
  "mayoclinic.org",
  "healthline.com",
  "wikipedia.org",
]);

/**
 * 1. AI VISIBILITY SCORE ENGINE
 * Strict 6-part weighted formula:
 * - Mention rate: 30%
 * - Position & prominence: 20%
 * - Citation share: 15%
 * - Sentiment & recommendation: 15%
 * - Factual accuracy: 10%
 * - Cross-model consistency: 10%
 */
export function calculateAiVisibilityScore(
  parsedResponses: ParsedLlmResponse[]
): AiVisibilityScoreBreakdown {
  if (parsedResponses.length === 0) {
    return {
      overallScore: 0,
      mentionRateScore: 0,
      positionProminenceScore: 0,
      citationShareScore: 0,
      sentimentRecommendationScore: 0,
      factualAccuracyScore: 0,
      crossModelConsistencyScore: 0,
      confidenceLevel: "Low",
      varianceStdDev: 0,
      scoringVersion: CURRENT_SCORING_VERSION,
    };
  }

  const total = parsedResponses.length;

  // 1. Mention Rate (30%)
  const mentionsCount = parsedResponses.filter((p) => p.brandMentioned).length;
  const mentionRate = (mentionsCount / total) * 100;

  // 2. Position & Prominence (20%)
  // Rank 1 = 100%, Rank 2 = 75%, Rank 3 = 50%, Rank 4+ = 25%, Unranked = 0%
  let totalRankPoints = 0;
  for (const p of parsedResponses) {
    if (!p.brandMentioned || p.rankPosition === null) continue;
    if (p.rankPosition === 1) totalRankPoints += 100;
    else if (p.rankPosition === 2) totalRankPoints += 75;
    else if (p.rankPosition === 3) totalRankPoints += 50;
    else totalRankPoints += 25;
  }
  const positionProminence = totalRankPoints / total;

  // 3. Citation Share (15%)
  // Measures presence of brand in cited sources vs total domain mentions
  let totalCitations = 0;
  let responsesWithCitations = 0;
  for (const p of parsedResponses) {
    totalCitations += p.citedDomains.length;
    if (p.brandMentioned && p.citedDomains.length > 0) {
      responsesWithCitations++;
    }
  }
  const citationShare = Math.min(
    100,
    Math.round((responsesWithCitations / Math.max(1, mentionsCount)) * 100)
  );

  // 4. Sentiment & Recommendation Strength (15%)
  // Maps recommendation strength and sentiment (-1 to +1) to 0-100
  let recPoints = 0;
  for (const p of parsedResponses) {
    if (!p.brandMentioned) continue;
    let strengthWeight = 50;
    if (p.recommendationStrength === "exclusive" || p.recommendationStrength === "top_pick") {
      strengthWeight = 100;
    } else if (p.recommendationStrength === "alternative") {
      strengthWeight = 75;
    } else if (p.recommendationStrength === "neutral") {
      strengthWeight = 50;
    } else if (p.recommendationStrength === "negative") {
      strengthWeight = 10;
    }

    // Blend strength with sentiment score (normalized to 0-100)
    const normalizedSentiment = (p.sentimentScore + 1) * 50;
    recPoints += (strengthWeight * 0.6) + (normalizedSentiment * 0.4);
  }
  const sentimentRecommendation = mentionsCount > 0 ? recPoints / mentionsCount : 0;

  // 5. Factual Accuracy (10%)
  // 100 minus hallucination penalty
  let totalClaims = 0;
  let accurateClaims = 0;
  for (const p of parsedResponses) {
    for (const c of p.factualClaims) {
      totalClaims++;
      if (c.isAccurate) accurateClaims++;
    }
  }
  const factualAccuracy =
    totalClaims > 0 ? (accurateClaims / totalClaims) * 100 : 92;

  // 6. Cross-Model Consistency (10%)
  // Measure variance across distinct models
  const modelMentionRates: Record<string, { mentions: number; total: number }> = {};
  for (const p of parsedResponses) {
    if (!modelMentionRates[p.modelId]) {
      modelMentionRates[p.modelId] = { mentions: 0, total: 0 };
    }
    modelMentionRates[p.modelId].total++;
    if (p.brandMentioned) modelMentionRates[p.modelId].mentions++;
  }

  const modelRates = Object.values(modelMentionRates).map(
    (m) => (m.mentions / Math.max(1, m.total)) * 100
  );
  const modelStdDev = calculateStdDev(modelRates);
  // Lower std dev = higher consistency score
  const crossModelConsistency = Math.max(0, Math.min(100, 100 - modelStdDev * 2));

  // Strict 6-part weighted composite (0 if brand has no mentions)
  const overallScore =
    mentionsCount === 0
      ? 0
      : Math.round(
          mentionRate * 0.3 +
          positionProminence * 0.2 +
          citationShare * 0.15 +
          sentimentRecommendation * 0.15 +
          factualAccuracy * 0.1 +
          crossModelConsistency * 0.1
        );

  // Confidence Level based on overall variance
  const runScoresByIteration: Record<number, number[]> = {};
  for (const p of parsedResponses) {
    if (!runScoresByIteration[p.iteration]) runScoresByIteration[p.iteration] = [];
    runScoresByIteration[p.iteration].push(p.brandMentioned ? 100 : 0);
  }
  const iterAverages = Object.values(runScoresByIteration).map(
    (arr) => arr.reduce((s, v) => s + v, 0) / arr.length
  );
  const varianceStdDev = calculateStdDev(iterAverages);

  let confidenceLevel: "High" | "Medium" | "Low" = "High";
  if (varianceStdDev >= 16) confidenceLevel = "Low";
  else if (varianceStdDev >= 8) confidenceLevel = "Medium";

  return {
    overallScore: Math.max(0, Math.min(100, overallScore)),
    mentionRateScore: Math.round(mentionRate),
    positionProminenceScore: Math.round(positionProminence),
    citationShareScore: Math.round(citationShare),
    sentimentRecommendationScore: Math.round(sentimentRecommendation),
    factualAccuracyScore: Math.round(factualAccuracy),
    crossModelConsistencyScore: Math.round(crossModelConsistency),
    confidenceLevel,
    varianceStdDev,
    scoringVersion: CURRENT_SCORING_VERSION,
  };
}

/**
 * 2. PRODUCT HEALTH SCORE ENGINE
 * Built from:
 * - Accuracy (20%)
 * - Sentiment (20%)
 * - Hallucination Rate penalty (20%)
 * - Cited Source Quality (20%)
 * - Content Readiness (20%: robots.txt, schema, llms.txt, page clarity)
 */
export function calculateProductHealthScore(
  parsedResponses: ParsedLlmResponse[],
  crawl?: CrawlData
): ProductHealthScoreBreakdown {
  if (parsedResponses.length === 0) {
    return {
      overallScore: 0,
      accuracyScore: 0,
      sentimentScore: 0,
      hallucinationRate: 0,
      citedSourceQualityScore: 0,
      contentReadiness: {
        score: 0,
        robotsAllowed: false,
        blockedBots: [],
        schemasDetected: [],
        hasLlmsTxt: false,
        pageClarityScore: 0,
        details: ["No crawl diagnostics available."],
      },
      confidenceLevel: "Low",
      scoringVersion: CURRENT_SCORING_VERSION,
    };
  }

  // 1. Accuracy
  let totalClaims = 0;
  let accurateClaims = 0;
  let totalHallucinations = 0;
  for (const p of parsedResponses) {
    totalHallucinations += p.hallucinationsDetected;
    for (const c of p.factualClaims) {
      totalClaims++;
      if (c.isAccurate) accurateClaims++;
    }
  }
  const accuracyScore = totalClaims > 0 ? Math.round((accurateClaims / totalClaims) * 100) : 90;
  const hallucinationRate = totalClaims > 0 ? Math.round((totalHallucinations / totalClaims) * 100) : 8;

  // 2. Sentiment Score (normalized to 0-100)
  const mentioned = parsedResponses.filter((p) => p.brandMentioned);
  let avgSentiment = 0;
  if (mentioned.length > 0) {
    const sum = mentioned.reduce((s, p) => s + (p.sentimentScore + 1) * 50, 0);
    avgSentiment = Math.round(sum / mentioned.length);
  } else {
    avgSentiment = 50;
  }

  // 3. Cited Source Quality
  let authorityHits = 0;
  let totalDomainsEvaluated = 0;
  for (const p of parsedResponses) {
    for (const d of p.citedDomains) {
      totalDomainsEvaluated++;
      if (HIGH_AUTHORITY_DOMAINS.has(d.toLowerCase())) {
        authorityHits++;
      }
    }
  }
  const citedSourceQualityScore =
    totalDomainsEvaluated > 0
      ? Math.min(100, Math.round((authorityHits / totalDomainsEvaluated) * 150) + 40)
      : 70;

  // 4. Content Readiness (robots.txt, schemas, llms.txt, clarity)
  let readinessScore = 50;
  const details: string[] = [];

  const robotsAllowed = crawl ? !crawl.robots.blocksAiBots : true;
  const blockedBots = crawl?.robots.blockedBots || [];
  if (robotsAllowed) {
    readinessScore += 15;
    details.push("robots.txt: All conversational AI crawlers allowed.");
  } else {
    readinessScore -= 20;
    details.push(`robots.txt: Blocked AI crawlers detected (${blockedBots.join(", ")}).`);
  }

  const schemasDetected = crawl?.detectedSchemas || [];
  if (schemasDetected.length >= 2) {
    readinessScore += 15;
    details.push(`Structured Data: ${schemasDetected.join(", ")} detected.`);
  } else if (schemasDetected.length === 1) {
    readinessScore += 8;
    details.push(`Structured Data: Basic schema (${schemasDetected[0]}) detected.`);
  } else {
    readinessScore -= 10;
    details.push("Structured Data: Missing JSON-LD schemas.");
  }

  const hasLlmsTxt = crawl?.llmsTxt?.status === "found";
  if (hasLlmsTxt) {
    readinessScore += 10;
    details.push("llms.txt: Direct AI markdown context file present.");
  } else {
    details.push("llms.txt: No /llms.txt file detected (recommended).");
  }

  const pageClarity = crawl?.pageClarityScore || 70;
  readinessScore = Math.min(100, Math.max(10, Math.round(readinessScore * 0.6 + pageClarity * 0.4)));

  // Overall Health Score (Average of the 5 pillars)
  const overallHealth = Math.round(
    accuracyScore * 0.2 +
    avgSentiment * 0.2 +
    (100 - hallucinationRate) * 0.2 +
    citedSourceQualityScore * 0.2 +
    readinessScore * 0.2
  );

  return {
    overallScore: Math.max(0, Math.min(100, overallHealth)),
    accuracyScore,
    sentimentScore: avgSentiment,
    hallucinationRate,
    citedSourceQualityScore,
    contentReadiness: {
      score: readinessScore,
      robotsAllowed,
      blockedBots,
      schemasDetected,
      hasLlmsTxt,
      pageClarityScore: pageClarity,
      details,
    },
    confidenceLevel: "High",
    scoringVersion: CURRENT_SCORING_VERSION,
  };
}

/**
 * 3. PER-MODEL PERFORMANCE BREAKDOWN
 */
export function calculateModelBreakdown(
  parsedResponses: ParsedLlmResponse[]
): ModelPerformance[] {
  const models: LlmModelId[] = [
    "chatgpt",
    "gemini",
    "claude",
    "perplexity",
    "grok",
    "copilot",
    "google_aio",
  ];

  const breakdown: ModelPerformance[] = [];

  for (const modelId of models) {
    const responses = parsedResponses.filter((p) => p.modelId === modelId);
    if (responses.length === 0) continue;

    const totalQueries = responses.length;
    const mentions = responses.filter((p) => p.brandMentioned);
    const mentionRate = Math.round((mentions.length / totalQueries) * 100);

    // Avg rank
    const ranked = mentions.filter((p) => p.rankPosition !== null);
    const avgRank =
      ranked.length > 0
        ? Math.round(
            (ranked.reduce((s, p) => s + (p.rankPosition || 0), 0) / ranked.length) * 10
          ) / 10
        : null;

    // Recommendation rate
    const recommended = mentions.filter((p) => p.isRecommended);
    const recommendationRate =
      mentions.length > 0 ? Math.round((recommended.length / mentions.length) * 100) : 0;

    // Sentiment
    const sentimentSum = mentions.reduce((s, p) => s + (p.sentimentScore + 1) * 50, 0);
    const sentimentScore =
      mentions.length > 0 ? Math.round(sentimentSum / mentions.length) : 50;

    // Accuracy
    let claims = 0;
    let accurate = 0;
    let hallucinations = 0;
    for (const p of responses) {
      hallucinations += p.hallucinationsDetected;
      for (const c of p.factualClaims) {
        claims++;
        if (c.isAccurate) accurate++;
      }
    }
    const accuracyScore = claims > 0 ? Math.round((accurate / claims) * 100) : 92;

    // Model Visibility Score
    const visibility = calculateAiVisibilityScore(responses).overallScore;

    // Top cited domains
    const domainCounts: Record<string, number> = {};
    for (const p of responses) {
      for (const d of p.citedDomains) {
        domainCounts[d] = (domainCounts[d] || 0) + 1;
      }
    }
    const topCitedDomains = Object.entries(domainCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([d]) => d);

    // Narrative Summary
    const meta = MODEL_METADATA[modelId];
    let narrative = `${meta.name} cites this brand in ${mentionRate}% of queries.`;
    if (avgRank && avgRank <= 2) {
      narrative += ` Strong top-tier prominence (average position #${avgRank}).`;
    } else if (avgRank) {
      narrative += ` Secondary recommendation tier (average position #${avgRank}).`;
    } else {
      narrative += ` Brand presence is nascent with limited structured citations.`;
    }

    breakdown.push({
      modelId,
      name: meta.name,
      provider: meta.provider,
      color: meta.color,
      visibilityScore: visibility,
      mentionRate,
      avgRank,
      recommendationRate,
      sentimentScore,
      accuracyScore,
      hallucinationCount: hallucinations,
      totalQueriesEvaluated: totalQueries,
      topCitedDomains,
      narrativeSummary: narrative,
    });
  }

  return breakdown;
}
