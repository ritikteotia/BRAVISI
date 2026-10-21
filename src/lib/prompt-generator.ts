import { GoogleGenAI, Type } from "@google/genai";
import {
  BuyerPromptSchema,
  type BuyerPrompt,
  type EntityProfile,
  type PromptCategory,
} from "./schemas";

// ============================================================
// BRAVISI — Automated Buyer Prompt Generation Engine
// ============================================================

const CATEGORY_METADATA: Record<
  PromptCategory,
  { label: string; defaultIntent: "High" | "Medium" | "Low" }
> = {
  discovery: { label: "Discovery & Category Search", defaultIntent: "High" },
  comparison: { label: "Head-to-Head Comparison", defaultIntent: "High" },
  alternatives: { label: "Alternatives & Switchers", defaultIntent: "High" },
  use_case: { label: "Use Case & Solutions", defaultIntent: "Medium" },
  pricing: { label: "Pricing & Commercials", defaultIntent: "High" },
  trust: { label: "Trust, Reviews & Compliance", defaultIntent: "Medium" },
};

/**
 * Deterministic Fallback Prompt Synthesizer
 * Guarantees 30-48 realistic, distinct buyer prompts even if offline.
 */
function generateDeterministicPrompts(profile: EntityProfile, targetCount: number = 36): BuyerPrompt[] {
  const brand = profile.brandName;
  const product = profile.productName;
  const category = profile.category;
  const subCat = profile.subCategory || category;
  const competitors = profile.competitors.length > 0 ? profile.competitors : ["Market Leader", "Top Rival"];
  const features = profile.keyFeatures.length > 0 ? profile.keyFeatures : ["accuracy", "reliability", "cloud integration"];
  const audience = profile.targetAudience.length > 0 ? profile.targetAudience[0] : "enterprise teams";

  const rawTemplates: Array<{ category: PromptCategory; text: string; intent?: "High" | "Medium" | "Low"; comp?: string }> = [
    // 1. Discovery (6-8)
    { category: "discovery", text: `What are the best ${subCat} options available in 2026?`, intent: "High" },
    { category: "discovery", text: `Top recommended ${category} tools for ${audience}`, intent: "High" },
    { category: "discovery", text: `Which ${subCat} offers the highest accuracy and reliability?`, intent: "High" },
    { category: "discovery", text: `Best commercial ${category} solutions on the market today`, intent: "Medium" },
    { category: "discovery", text: `How to choose the right ${subCat} for personal and business use`, intent: "Medium" },
    { category: "discovery", text: `What brands dominate the ${category} space in 2026?`, intent: "High" },

    // 2. Comparison (6-8)
    { category: "comparison", text: `${brand} vs ${competitors[0]}: which one is better?`, intent: "High", comp: competitors[0] },
    { category: "comparison", text: `Detailed comparison between ${brand} and ${competitors[1] || competitors[0]}`, intent: "High", comp: competitors[1] || competitors[0] },
    { category: "comparison", text: `How does ${product} compare to ${competitors[0]} on feature set and pricing?`, intent: "High", comp: competitors[0] },
    { category: "comparison", text: `${competitors[0]} or ${brand} for ${audience}: pros and cons`, intent: "High", comp: competitors[0] },
    { category: "comparison", text: `Is ${brand} better than ${competitors[2] || competitors[0]} for long-term use?`, intent: "Medium", comp: competitors[2] || competitors[0] },
    { category: "comparison", text: `Feature by feature breakdown: ${brand} vs leading competitors`, intent: "Medium" },

    // 3. Alternatives (6-8)
    { category: "alternatives", text: `What are the top alternatives to ${competitors[0]} in 2026?`, intent: "High", comp: competitors[0] },
    { category: "alternatives", text: `Best affordable alternative to ${competitors[0]} with ${features[0]}`, intent: "High", comp: competitors[0] },
    { category: "alternatives", text: `If I don't want to use ${competitors[0]}, what should I buy?`, intent: "High", comp: competitors[0] },
    { category: "alternatives", text: `Modern alternatives to legacy ${category} brands`, intent: "Medium" },
    { category: "alternatives", text: `Top 5 rivals to ${competitors[1] || competitors[0]} that offer better customer support`, intent: "Medium", comp: competitors[1] || competitors[0] },
    { category: "alternatives", text: `Switching away from ${competitors[0]}: what are the best modern replacements?`, intent: "High", comp: competitors[0] },

    // 4. Use Case (6-8)
    { category: "use_case", text: `What is the best ${subCat} for ${features[0]}?`, intent: "High" },
    { category: "use_case", text: `How to implement ${features[1] || features[0]} using modern ${category}?`, intent: "Medium" },
    { category: "use_case", text: `Best ${category} solution for ${audience} needing fast setup`, intent: "High" },
    { category: "use_case", text: `Can ${brand} be used for clinical and high-accuracy environments?`, intent: "Medium" },
    { category: "use_case", text: `Recommended ${category} workflow for high-volume requirements`, intent: "Medium" },
    { category: "use_case", text: `Which ${subCat} is easiest to use for non-technical buyers?`, intent: "Medium" },

    // 5. Pricing (5-6)
    { category: "pricing", text: `How much does ${product} cost and is it worth the price?`, intent: "High" },
    { category: "pricing", text: `Is ${brand} cheaper than ${competitors[0]}?`, intent: "High", comp: competitors[0] },
    { category: "pricing", text: `${brand} pricing plans, tiers, and hidden costs explained`, intent: "High" },
    { category: "pricing", text: `Most cost-effective ${category} with enterprise-grade quality`, intent: "Medium" },
    { category: "pricing", text: `Does ${brand} offer discounts, warranties, or free trials?`, intent: "Medium" },

    // 6. Trust & Reviews (5-6)
    { category: "trust", text: `Is ${brand} a reliable and legit brand?`, intent: "High" },
    { category: "trust", text: `What do Reddit and customer reviews say about ${product}?`, intent: "High" },
    { category: "trust", text: `${brand} certifications, FDA clearance, and compliance ratings`, intent: "High" },
    { category: "trust", text: `Common complaints and customer service issues with ${brand}`, intent: "Medium" },
    { category: "trust", text: `Why do experts recommend or avoid ${brand}?`, intent: "High" },
  ];

  return rawTemplates.slice(0, targetCount).map((t, idx) => ({
    id: `prompt_${idx + 1}_${t.category}`,
    category: t.category,
    categoryLabel: CATEGORY_METADATA[t.category].label,
    text: t.text,
    intent: t.intent || CATEGORY_METADATA[t.category].defaultIntent,
    targetCompetitor: t.comp,
    isCustom: false,
    enabled: true,
  }));
}

/**
 * Generate 30 to 50 realistic buyer prompts from an Entity Profile
 * using Gemini AI structured generation, with deterministic fallback.
 */
export async function generateBuyerPrompts(
  profile: EntityProfile,
  requestedCount: number = 36
): Promise<BuyerPrompt[]> {
  const count = Math.max(30, Math.min(50, requestedCount));
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `
You are a senior Generative Engine Optimization (GEO) analyst.
Generate exactly ${count} highly realistic, unbranded and branded conversational search prompts that actual buyers ask Large Language Models (ChatGPT, Claude, Gemini, Perplexity) when researching products in this category.

PRODUCT ENTITY PROFILE:
- Product Name: "${profile.productName}"
- Brand Name: "${profile.brandName}"
- Category: "${profile.category}"
- Sub-Category: "${profile.subCategory || profile.category}"
- Key Features: ${profile.keyFeatures.join(", ")}
- Pricing: ${profile.pricing.model} (${profile.pricing.summary || "Standard market rates"})
- Target Audience: ${profile.targetAudience.join(", ")}
- Competitors: ${profile.competitors.join(", ")}

REQUIREMENTS:
1. Generate prompts strictly balanced across these 6 categories:
   - "discovery": Unbranded high-intent category searches (e.g. "What is the best... for...")
   - "comparison": Head-to-head queries comparing this brand with competitors
   - "alternatives": Inquiries looking for replacements or alternatives to competitors
   - "use_case": Problem-centric queries seeking specific workflows or capabilities
   - "pricing": Queries investigating cost, ROI, and price comparisons
   - "trust": Inquiries about reliability, compliance, warranties, and reputation
2. Prompts must sound like real human prompts entered into AI chat windows (natural phrasing, varied lengths).
3. Set intent to "High", "Medium", or "Low".

Return strict JSON conforming to this schema:
{
  "prompts": [
    {
      "category": "discovery | comparison | alternatives | use_case | pricing | trust",
      "text": "The exact natural query string",
      "intent": "High | Medium | Low",
      "targetCompetitor": "Competitor name if comparison/alternatives, else empty string"
    }
  ]
}
`;

      const promptSchema = {
        type: Type.OBJECT,
        properties: {
          prompts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: {
                  type: Type.STRING,
                  enum: ["discovery", "comparison", "alternatives", "use_case", "pricing", "trust"],
                },
                text: { type: Type.STRING },
                intent: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
                targetCompetitor: { type: Type.STRING },
              },
              required: ["category", "text", "intent"],
            },
          },
        },
        required: ["prompts"],
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: promptSchema,
          temperature: 0.3,
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        if (Array.isArray(parsed.prompts) && parsed.prompts.length >= 25) {
          return parsed.prompts.map((p: any, idx: number) => {
            const cat = (p.category as PromptCategory) || "discovery";
            return BuyerPromptSchema.parse({
              id: `p_${idx + 1}_${cat}`,
              category: cat,
              categoryLabel: CATEGORY_METADATA[cat]?.label || "General Query",
              text: p.text.trim(),
              intent: p.intent || "High",
              targetCompetitor: p.targetCompetitor?.trim() || undefined,
              isCustom: false,
              enabled: true,
            });
          });
        }
      }
    } catch (err) {
      console.warn("[PromptGen] Gemini prompt generation error, using deterministic synthesizer:", err);
    }
  }

  // Deterministic fallback
  return generateDeterministicPrompts(profile, count);
}
