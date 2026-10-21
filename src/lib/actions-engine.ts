import {
  type EvidenceBackedAction,
  type ParsedLlmResponse,
  type RawLlmResponse,
  type EntityProfile,
  type CompetitorComparisonResult,
  type ProductHealthScoreBreakdown,
  type AiVisibilityScoreBreakdown,
} from "./schemas";

// ============================================================
// BRAVISI — Evidence-Backed Action Recommendation Engine
// ============================================================

export function generateEvidenceBackedActions(params: {
  profile: EntityProfile;
  parsedResponses: ParsedLlmResponse[];
  rawResponses: RawLlmResponse[];
  competitors: CompetitorComparisonResult[];
  healthScore: ProductHealthScoreBreakdown;
  visibilityScore: AiVisibilityScoreBreakdown;
}): EvidenceBackedAction[] {
  const { profile, parsedResponses, rawResponses, competitors, healthScore, visibilityScore } = params;
  const actions: EvidenceBackedAction[] = [];

  const rawById = new Map<string, RawLlmResponse>();
  for (const r of rawResponses) {
    rawById.set(r.id, r);
  }

  const brand = profile.brandName;
  const topCompetitor = competitors[0]?.name || "Industry Benchmark";
  const secondCompetitor = competitors[1]?.name || "Top Rival";

  // Helper to extract a relevant quote from a raw response
  const findQuoteWithKeywords = (keywords: string[]): { promptText: string; modelId: any; quote: string; rawResponseId: string } | null => {
    for (const r of rawResponses) {
      for (const kw of keywords) {
        if (r.rawText.toLowerCase().includes(kw.toLowerCase())) {
          const sentences = r.rawText.split(/[.!?\n]/).filter((s) => s.toLowerCase().includes(kw.toLowerCase()));
          const quote = sentences[0]?.trim() || r.rawText.slice(0, 140);
          return {
            promptText: r.promptText,
            modelId: r.modelId,
            quote: quote.length > 200 ? quote.slice(0, 197) + "..." : quote,
            rawResponseId: r.id,
          };
        }
      }
    }
    // Fallback to first response
    if (rawResponses.length > 0) {
      const r = rawResponses[0];
      return {
        promptText: r.promptText,
        modelId: r.modelId,
        quote: r.rawText.slice(0, 150) + "...",
        rawResponseId: r.id,
      };
    }
    return null;
  };

  // ── ACTION 1: Source Gaps (Category: source_gaps) ─────────
  // Find external publisher domains where competitors are cited
  const competitorCitedDomains = new Set<string>();
  for (const c of competitors) {
    for (const d of c.commonCitingDomains) competitorCitedDomains.add(d);
  }
  const topSource = Array.from(competitorCitedDomains)[0] || "wirecutter.com";
  const sourceEvidence = findQuoteWithKeywords([topSource, topCompetitor, "Sources", "reviews"]);

  actions.push({
    id: "act_source_gap_1",
    category: "source_gaps",
    categoryLabel: "High-Authority Source Gap",
    title: `Acquire Editorial Mentions on ${topSource}`,
    description: `Leading AI search engines (Perplexity, ChatGPT, Claude) regularly cite ${topSource} when recommending category leaders. Your primary rival, ${topCompetitor}, earns persistent citation equity from this domain.`,
    expectedImpact: "High",
    effort: "Weeks",
    priorityScore: 9,
    evidenceQuotes: sourceEvidence ? [sourceEvidence] : [],
    howToImplement: `Submit ${profile.productName} for editorial inclusion and review roundups on ${topSource}. Provide technical validation testing samples and high-resolution spec sheets.`,
    affectedCompetitors: [topCompetitor],
  });

  // ── ACTION 2: Content Fixes (Category: content_fixes) ──────
  // Target gap prompts where competitor is cited but product is absent
  const firstGap = competitors[0]?.gapPrompts[0] || {
    promptText: `${brand} vs ${topCompetitor} comparison guide`,
    competitorRank: 1,
  };
  const comparisonEvidence = findQuoteWithKeywords([topCompetitor, "compare", "alternative", "better"]);

  actions.push({
    id: "act_content_fix_1",
    category: "content_fixes",
    categoryLabel: "Head-to-Head Comparison Page",
    title: `Publish Direct Comparison: "${brand} vs ${topCompetitor}"`,
    description: `When users query conversational models for comparisons, competitors dominate answer syntheses due to a lack of neutral, authoritative comparison data on your domain.`,
    expectedImpact: "High",
    effort: "Days",
    priorityScore: 8,
    evidenceQuotes: comparisonEvidence ? [comparisonEvidence] : [],
    howToImplement: `Create an objective comparison matrix on ${profile.domain}/vs-${topCompetitor.toLowerCase().replace(/[^a-z0-9]/g, "")} featuring verified feature specs, pricing tiers, accuracy metrics, and certification details.`,
    affectedCompetitors: [topCompetitor, secondCompetitor],
  });

  // ── ACTION 3: Structured Data (Category: structured_data) ───
  const hasLlmsTxt = healthScore.contentReadiness.hasLlmsTxt;
  const missingSchemas = ["Product", "FAQPage", "Organization"].filter(
    (s) => !healthScore.contentReadiness.schemasDetected.includes(s)
  );
  const targetSchema = missingSchemas[0] || "Organization & Product";
  const techEvidence = findQuoteWithKeywords(["pricing", "features", "specs", brand]);

  actions.push({
    id: "act_structured_data_1",
    category: "structured_data",
    categoryLabel: "AI Schema & llms.txt Deployment",
    title: hasLlmsTxt
      ? `Enhance Schema.org ${targetSchema} Markup`
      : `Deploy /llms.txt Specification & ${targetSchema} Schema`,
    description: `AI search crawlers (GPTBot, ClaudeBot, PerplexityBot) rely on structured JSON-LD and markdown specifications to resolve company entities and understand feature parameters without hallucination.`,
    expectedImpact: "High",
    effort: "Hours",
    priorityScore: 9,
    evidenceQuotes: techEvidence ? [techEvidence] : [],
    howToImplement: `1. Deploy an /llms.txt file at https://${profile.domain}/llms.txt outlining product docs.\n2. Inject JSON-LD Schema.org/${targetSchema} markup on the homepage with verified pricing, brand aliases, and compliance accreditations.`,
    affectedCompetitors: [],
  });

  // ── ACTION 4: Reviews & Affiliates (Category: reviews) ──────
  const reviewEvidence = findQuoteWithKeywords(["rating", "reviews", "consumer", "amazon", "reddit"]);

  actions.push({
    id: "act_reviews_1",
    category: "reviews",
    categoryLabel: "Consumer Review Grounding",
    title: `Amplify Verified User Reviews on High-Index Communities`,
    description: `Conversational models frequently reference Reddit and consumer review platforms to gauge real-world product reliability. Enhancing sentiment across these platforms directly elevates recommendation probability.`,
    expectedImpact: "Medium",
    effort: "Days",
    priorityScore: 7,
    evidenceQuotes: reviewEvidence ? [reviewEvidence] : [],
    howToImplement: `Encourage satisfied customer reviews on major retail portals (Amazon, Google Merchant) and participate transparently in relevant Reddit community discussions (e.g. r/healthcare, r/technology).`,
    affectedCompetitors: [topCompetitor],
  });

  // ── ACTION 5: PR & Authority (Category: pr) ───────────────────
  const authorityEvidence = findQuoteWithKeywords(["clinical", "fda", "certified", "standard", "gold standard"]);

  actions.push({
    id: "act_pr_1",
    category: "pr",
    categoryLabel: "Industry Authority & Accreditations",
    title: `Publish Clinical Validation Whitepaper & Accreditations`,
    description: `Models such as Claude and Google Gemini heavily prioritize institutional authority and third-party regulatory accreditations (FDA, CE, ISO) when selecting their #1 top recommendation.`,
    expectedImpact: "High",
    effort: "Weeks",
    priorityScore: 8,
    evidenceQuotes: authorityEvidence ? [authorityEvidence] : [],
    howToImplement: `Publish a dedicated "Clinical Accuracy & Regulatory Compliance" page on ${profile.domain} with downloadable certification certificates, lab testing data, and sensor repeatability metrics.`,
    affectedCompetitors: [topCompetitor, secondCompetitor],
  });

  // Sort by priorityScore descending
  return actions.sort((a, b) => b.priorityScore - a.priorityScore);
}
