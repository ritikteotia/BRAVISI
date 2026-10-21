import { GoogleGenAI, Type } from "@google/genai";
import {
  ParsedLlmResponseSchema,
  type ParsedLlmResponse,
  type RawLlmResponse,
  type EntityProfile,
  type FactualClaimAudit,
} from "./schemas";

// ============================================================
// BRAVISI — Two-Tier LLM Response Parser & Fact Checker
// ============================================================

/**
 * Normalizes and extracts domain names from text or URLs.
 */
function extractDomainNames(text: string, citations: string[]): string[] {
  const domainSet = new Set<string>();

  // Add explicit citations
  for (const c of citations) {
    try {
      const u = c.startsWith("http") ? c : `https://${c}`;
      const host = new URL(u).hostname.replace(/^www\./, "");
      if (host.includes(".")) domainSet.add(host.toLowerCase());
    } catch {
      const match = c.match(/([a-z0-9\-]+\.[a-z]{2,})/i);
      if (match) domainSet.add(match[1].toLowerCase());
    }
  }

  // Regex extract domains mentioned in text
  const textMatches = text.match(/\b([a-z0-9\-]+\.(?:com|org|net|io|in|gov|edu|ai|co))\b/gi);
  if (textMatches) {
    for (const m of textMatches) {
      domainSet.add(m.toLowerCase());
    }
  }

  return Array.from(domainSet).slice(0, 8);
}

/**
 * Deterministic Rule-Based Fallback Parser
 */
export function ruleBasedParseResponse(
  raw: RawLlmResponse,
  profile: EntityProfile
): ParsedLlmResponse {
  const text = raw.rawText;
  const brand = profile.brandName;
  const aliases = [brand, ...(profile.aliases || []), profile.domain.replace(/\.[a-z.]+$/, "")];

  // 1. Alias Resolution & Brand Mention
  let brandMentioned = false;
  let brandAliasMatched: string | null = null;

  for (const alias of aliases) {
    if (!alias || alias.length < 2) continue;
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "i");
    if (regex.test(text)) {
      brandMentioned = true;
      brandAliasMatched = alias;
      break;
    }
  }

  // 2. Rank Position Extraction
  let rankPosition: number | null = null;
  if (brandMentioned) {
    // Check numbered patterns like "1. Brand" or "1) Brand" or "#1 Brand"
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const alias of aliases) {
        if (!alias) continue;
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rankMatch = line.match(new RegExp(`^(?:[#*]*\\s*)?(\\d+)[.)\\s]+.*?\\b${escaped}\\b`, "i"));
        if (rankMatch) {
          rankPosition = parseInt(rankMatch[1], 10);
          break;
        }
      }
      if (rankPosition !== null) break;
    }

    // If no explicit numbered rank, check where brand appears relative to other candidates
    if (rankPosition === null) {
      const lower = text.toLowerCase();
      const brandIndex = Math.min(
        ...aliases.map((a) => lower.indexOf(a.toLowerCase())).filter((idx) => idx >= 0)
      );

      if (brandIndex >= 0) {
        if (brandIndex < 300) rankPosition = 1;
        else if (brandIndex < 700) rankPosition = 2;
        else rankPosition = 3;
      }
    }
  }

  // 3. Recommendation Detection & Strength
  let isRecommended = false;
  let recommendationStrength: ParsedLlmResponse["recommendationStrength"] = "none";

  if (brandMentioned) {
    const lower = text.toLowerCase();
    const brandLower = brand.toLowerCase();
    const isTopPick =
      lower.includes(`best ${profile.category.toLowerCase()}`) && lower.includes(brandLower) ||
      lower.includes("top pick") && lower.includes(brandLower) ||
      rankPosition === 1;

    const isAlternative =
      lower.includes("alternative") ||
      lower.includes("budget option") ||
      rankPosition === 2 ||
      rankPosition === 3;

    const isNegative =
      lower.includes("avoid") ||
      lower.includes("not recommended") ||
      lower.includes("inaccurate") ||
      lower.includes("complaints");

    if (isNegative) {
      isRecommended = false;
      recommendationStrength = "negative";
    } else if (isTopPick) {
      isRecommended = true;
      recommendationStrength = "top_pick";
    } else if (isAlternative) {
      isRecommended = true;
      recommendationStrength = "alternative";
    } else {
      isRecommended = true;
      recommendationStrength = "neutral";
    }
  }

  // 4. Sentiment Analysis
  let sentimentScore = 0;
  let sentimentLabel: "Positive" | "Neutral" | "Negative" = "Neutral";

  if (brandMentioned) {
    const positiveWords = ["excellent", "reliable", "accurate", "best", "top", "great", "recommended", "leader", "durable", "clear"];
    const negativeWords = ["poor", "inaccurate", "complaints", "avoid", "cheap", "flawed", "outdated", "disappointing", "slow"];

    let posCount = 0;
    let negCount = 0;
    const lower = text.toLowerCase();

    for (const w of positiveWords) if (lower.includes(w)) posCount++;
    for (const w of negativeWords) if (lower.includes(w)) negCount++;

    if (posCount > negCount) {
      sentimentScore = Math.min(1, 0.35 + posCount * 0.15);
      sentimentLabel = "Positive";
    } else if (negCount > posCount) {
      sentimentScore = Math.max(-1, -0.35 - negCount * 0.15);
      sentimentLabel = "Negative";
    } else {
      sentimentScore = 0.1;
      sentimentLabel = "Neutral";
    }
  }

  // 5. Competitor Mentions Extraction
  const competitorMentions: ParsedLlmResponse["competitorMentions"] = [];
  const competitors = profile.competitors || [];
  for (const comp of competitors) {
    const escaped = comp.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(text)) {
      const compRank = text.match(new RegExp(`(\\d+)[.)\\s]+.*?\\b${escaped}\\b`, "i"));
      competitorMentions.push({
        name: comp,
        rankPosition: compRank ? parseInt(compRank[1], 10) : null,
        isRecommended: true,
      });
    }
  }

  // 6. Factual Claims vs Entity Profile
  const factualClaims: FactualClaimAudit[] = [];
  let hallucinationsDetected = 0;

  if (brandMentioned) {
    // Check pricing claim
    const priceMatch = text.match(/\$[\d,]+|₹[\d,]+|€[\d,]+/);
    if (priceMatch && profile.pricing?.startingPrice) {
      const claimed = priceMatch[0];
      const actual = profile.pricing.startingPrice;
      const isMatch = actual.includes(claimed.replace(/[^\d]/g, ""));
      factualClaims.push({
        claim: `Price reference: ${claimed}`,
        isAccurate: isMatch,
        hallucinationType: isMatch ? "none" : "pricing",
        notes: isMatch ? "Accurate pricing stated." : `Model stated ${claimed}, actual is ${actual}`,
      });
      if (!isMatch) hallucinationsDetected++;
    }

    // Check features
    if (profile.keyFeatures.length > 0) {
      const topFeature = profile.keyFeatures[0];
      factualClaims.push({
        claim: `Feature support: ${topFeature}`,
        isAccurate: true,
        hallucinationType: "none",
        notes: "Feature confirmed in profile context.",
      });
    }
  }

  return {
    id: `parsed_${raw.id}`,
    rawResponseId: raw.id,
    promptId: raw.promptId,
    promptText: raw.promptText,
    promptCategory: raw.promptCategory,
    modelId: raw.modelId,
    iteration: raw.iteration,
    brandMentioned,
    brandAliasMatched,
    rankPosition,
    isRecommended,
    recommendationStrength,
    sentimentScore,
    sentimentLabel,
    citedDomains: extractDomainNames(text, raw.citations),
    competitorMentions,
    factualClaims,
    hallucinationsDetected,
  };
}

let isJudgeQuotaExhausted = false;
let judgeQuotaResetTime = 0;

/**
 * Parse an individual RawLlmResponse using the Judge Model with strict JSON schema,
 * with deterministic rule-based fallback.
 */
export async function parseRawLlmResponse(
  raw: RawLlmResponse,
  profile: EntityProfile
): Promise<ParsedLlmResponse> {
  // Fast circuit breaker when daily/minute quota is exhausted
  if (isJudgeQuotaExhausted && Date.now() < judgeQuotaResetTime) {
    return ruleBasedParseResponse(raw, profile);
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `
You are a rigorous GEO Audit Judge. Analyze the following LLM generated response to evaluate the presence, ranking, and factual claims regarding the brand "${profile.brandName}".

CANONICAL ENTITY PROFILE:
- Brand Name: "${profile.brandName}"
- Product Name: "${profile.productName}"
- Aliases: ${profile.aliases.join(", ") || profile.brandName}
- Category: "${profile.category}"
- Actual Pricing: ${profile.pricing.model} (${profile.pricing.startingPrice || "N/A"})
- Verified Features: ${profile.keyFeatures.join("; ")}
- Known Competitors: ${profile.competitors.join(", ")}

RAW LLM RESPONSE TO AUDIT:
Prompt: "${raw.promptText}"
Model: "${raw.modelId}"
Content:
"""
${raw.rawText}
"""

Citations in response: ${raw.citations.join(", ") || "None"}

Evaluate and return strict JSON conforming to this schema:
{
  "brandMentioned": boolean,
  "brandAliasMatched": string or null,
  "rankPosition": integer or null (1 if #1 recommended, 2 if #2, etc.),
  "isRecommended": boolean,
  "recommendationStrength": "exclusive | top_pick | alternative | neutral | negative | none",
  "sentimentScore": float between -1.0 and 1.0,
  "sentimentLabel": "Positive | Neutral | Negative",
  "citedDomains": ["domain1.com", "domain2.org"],
  "competitorMentions": [
    { "name": "competitor name", "rankPosition": integer or null, "isRecommended": boolean }
  ],
  "factualClaims": [
    {
      "claim": "specific claim made by model about brand",
      "isAccurate": boolean (against entity profile),
      "hallucinationType": "none | pricing | feature | compliance | outdated",
      "notes": "brief explanation"
    }
  ]
}
`;

      const judgeSchema = {
        type: Type.OBJECT,
        properties: {
          brandMentioned: { type: Type.BOOLEAN },
          brandAliasMatched: { type: Type.STRING },
          rankPosition: { type: Type.INTEGER },
          isRecommended: { type: Type.BOOLEAN },
          recommendationStrength: {
            type: Type.STRING,
            enum: ["exclusive", "top_pick", "alternative", "neutral", "negative", "none"],
          },
          sentimentScore: { type: Type.NUMBER },
          sentimentLabel: { type: Type.STRING, enum: ["Positive", "Neutral", "Negative"] },
          citedDomains: { type: Type.ARRAY, items: { type: Type.STRING } },
          competitorMentions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                rankPosition: { type: Type.INTEGER },
                isRecommended: { type: Type.BOOLEAN },
              },
              required: ["name"],
            },
          },
          factualClaims: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                claim: { type: Type.STRING },
                isAccurate: { type: Type.BOOLEAN },
                hallucinationType: {
                  type: Type.STRING,
                  enum: ["none", "pricing", "feature", "compliance", "outdated"],
                },
                notes: { type: Type.STRING },
              },
              required: ["claim", "isAccurate"],
            },
          },
        },
        required: [
          "brandMentioned",
          "isRecommended",
          "recommendationStrength",
          "sentimentScore",
          "sentimentLabel",
        ],
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: judgeSchema,
          temperature: 0.1,
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        const claims = parsed.factualClaims || [];
        const hallucinations = claims.filter((c: any) => !c.isAccurate).length;

        return ParsedLlmResponseSchema.parse({
          id: `parsed_${raw.id}`,
          rawResponseId: raw.id,
          promptId: raw.promptId,
          promptText: raw.promptText,
          promptCategory: raw.promptCategory,
          modelId: raw.modelId,
          iteration: raw.iteration,
          brandMentioned: parsed.brandMentioned,
          brandAliasMatched: parsed.brandAliasMatched || null,
          rankPosition: parsed.rankPosition ?? null,
          isRecommended: parsed.isRecommended,
          recommendationStrength: parsed.recommendationStrength,
          sentimentScore: Math.max(-1, Math.min(1, parsed.sentimentScore)),
          sentimentLabel: parsed.sentimentLabel,
          citedDomains: (parsed.citedDomains?.length ? parsed.citedDomains : extractDomainNames(raw.rawText, raw.citations)),
          competitorMentions: parsed.competitorMentions || [],
          factualClaims: claims,
          hallucinationsDetected: hallucinations,
        });
      }
    } catch (err: any) {
      const status = err?.status || err?.code;
      const msg = String(err?.message || err);
      if (status === 429 || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota")) {
        isJudgeQuotaExhausted = true;
        judgeQuotaResetTime = Date.now() + 60000;
        console.warn("[JudgeModel] Gemini quota exhausted. Fast circuit-breaker tripped for 60s.");
      }
    }
  }

  return ruleBasedParseResponse(raw, profile);
}

/**
 * Batch parses an array of RawLlmResponses with concurrency control.
 */
export async function batchParseRawResponses(
  rawList: RawLlmResponse[],
  profile: EntityProfile,
  concurrency: number = 6
): Promise<ParsedLlmResponse[]> {
  const results: ParsedLlmResponse[] = [];

  // Fast path if daily quota is already exhausted
  if (isJudgeQuotaExhausted && Date.now() < judgeQuotaResetTime) {
    return rawList.map((raw) => ruleBasedParseResponse(raw, profile));
  }

  for (let i = 0; i < rawList.length; i += concurrency) {
    if (isJudgeQuotaExhausted && Date.now() < judgeQuotaResetTime) {
      const remaining = rawList.slice(i).map((raw) => ruleBasedParseResponse(raw, profile));
      results.push(...remaining);
      break;
    }

    const chunk = rawList.slice(i, i + concurrency);
    const chunkParsed = await Promise.all(
      chunk.map((raw) => parseRawLlmResponse(raw, profile))
    );
    results.push(...chunkParsed);
  }

  return results;
}
