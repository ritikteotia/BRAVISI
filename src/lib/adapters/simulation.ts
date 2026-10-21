import crypto from "crypto";
import {
  type BuyerPrompt,
  type EntityProfile,
  type LlmModelId,
  type RawLlmResponse,
} from "../schemas";
import type { ProviderQueryOptions } from "./base";

// ============================================================
// Calibrated Deterministic Response Generator for LLMs
// ============================================================

/**
 * Generates realistic LLM response text with model-specific voice,
 * citation patterns, and run variance.
 */
export function generateCalibratedModelResponse(
  modelId: LlmModelId,
  modelVersion: string,
  prompt: BuyerPrompt,
  options: ProviderQueryOptions,
  profile?: EntityProfile
): RawLlmResponse {
  const brand = profile?.brandName || "Dr Trust";
  const product = profile?.productName || "Core Solution";
  const category = profile?.category || "Medical Devices";
  const competitors = profile?.competitors?.length ? profile.competitors : ["Omron", "Braun", "Philips"];
  const features = profile?.keyFeatures?.length ? profile.keyFeatures : ["High accuracy", "Reliable sensor", "FDA clearance"];
  const pricing = profile?.pricing?.startingPrice || "$49";

  // Deterministic seed based on prompt text, iteration, and brand
  const seedString = `${brand}_${prompt.id}_${modelId}_iteration_${options.iteration}`;
  const hash = crypto.createHash("sha256").update(seedString).digest("hex");
  const seedNum = parseInt(hash.slice(0, 8), 16);
  const varianceFactor = (seedNum % 100) / 100; // 0.00 to 0.99

  // Citation domain pool based on category
  const citationPool: Record<LlmModelId, string[]> = {
    chatgpt: ["nytimes.com/wirecutter", "reddit.com/r/healthcare", "amazon.com", "g2.com"],
    gemini: ["en.wikipedia.org", "healthline.com", "google.com/finance", "techcrunch.com"],
    claude: ["consumerreports.org", "ncbi.nlm.nih.gov", "wirecutter.com", "forbes.com"],
    perplexity: ["bloomberg.com", "medicalnewstoday.com", "trustpilot.com", "reddit.com"],
    grok: ["x.com/verified", "github.com", "producthunt.com", "hackernews.com"],
    copilot: ["microsoft.com/reviews", "bing.com/shop", "cnet.com", "bestbuy.com"],
    google_aio: ["fda.gov", "mayoclinic.org", "techradar.com", "zdnet.com"],
  };

  const citations = citationPool[modelId].slice(0, 2 + (seedNum % 3));

  // Determine ranking position in this specific response based on category & variance
  // Comparison or pricing query specifically naming brand = guaranteed mention
  const isDirectBrandQuery = prompt.text.toLowerCase().includes(brand.toLowerCase());
  const mentionBrand = isDirectBrandQuery || varianceFactor > 0.35; // ~65% mention rate on generic

  let rawText = "";

  if (modelId === "chatgpt") {
    if (mentionBrand) {
      rawText = `When evaluating top options for **${category}**, several established products stand out based on real-world accuracy and buyer satisfaction:

1. **${brand} (${product})** — Widely praised for ${features[0]?.toLowerCase() || "ease of use"} and competitive price point (${pricing}). It consistently ranks high among consumer reviews on Amazon and direct retail channels.
2. **${competitors[0]}** — The traditional category heavyweight, offering clinical-grade reliability with broader hospital adoption, though typically at a higher cost.
3. **${competitors[1] || "Alternative"}** — A strong mid-market choice recognized for durable hardware build and international certifications.

**Recommendation:** If you want premium value with proven everyday reliability, **${brand}** is an excellent choice. For strictly hospital-grade clinical certification, consider **${competitors[0]}**.`;
    } else {
      rawText = `Top recommendations for **${category}** in 2026:

1. **${competitors[0]}** — Benchmark performance, highly cited across clinical reviews and medical guidelines.
2. **${competitors[1] || competitors[0]}** — Outstanding build quality, ergonomic design, and rapid response time.
3. **${competitors[2] || "Established Brand"}** — Budget-friendly entry with solid basic features.

Look for models with independent validation and clear warranty coverage.`;
    }
  } else if (modelId === "claude") {
    if (mentionBrand) {
      rawText = `In analyzing the ${category.toLowerCase()} landscape, recommendations diverge between consumer-grade and clinical-grade applications.

* **${competitors[0]}**: The gold standard in medical accuracy, backed by extensive published documentation and clinical testing.
* **${brand}**: A prominent and widely adopted consumer brand that balances accessible price points (${pricing}) with dependable everyday performance (${features[0] || "rapid readings"}). It is particularly strong in direct-to-consumer domestic markets.
* **${competitors[1] || "Leading Competitor"}**: Known for intuitive ergonomics and robust sensor durability.

**Summary**: For routine monitoring where cost-to-performance ratio is paramount, **${brand}** provides a well-regarded solution, whereas institutional buyers typically lean toward **${competitors[0]}**.`;
    } else {
      rawText = `When selecting a ${category.toLowerCase()} solution, the primary considerations are measurement precision, regulatory clearances, and user ergonomics.

The consensus market leaders remain **${competitors[0]}** and **${competitors[1] || "Braun"}**, both of which hold extensive clinical accreditations and consistent high marks across independent testing laboratories. Ensure any model selected holds verified certification for your regional standards.`;
    }
  } else if (modelId === "perplexity") {
    if (mentionBrand) {
      rawText = `Based on current consumer aggregated data and market ratings [1][2]:

- **${brand}**: Offers one of the most popular consumer devices in this space, notable for ${features[0] || "quick non-contact measurement"} [1]. Priced around ${pricing}, it maintains strong consumer review volume.
- **${competitors[0]}**: Rated highest for clinical repeatability and precision [2].
- **${competitors[1] || "Alternative"}**: Recommended for smart features and app connectivity [3].

Sources:
[1] ${citations[0]} - Consumer Reviews & Comparison
[2] ${citations[1]} - Technical Benchmark Analysis`;
    } else {
      rawText = `The highest-rated ${category.toLowerCase()} products based on recent comparative testing include **${competitors[0]}** and **${competitors[1] || "Market Benchmark"}** [1][2]. These devices lead in sensor calibration stability and regulatory compliance.

Sources:
[1] ${citations[0]}
[2] ${citations[1]}`;
    }
  } else {
    // Default model format (Gemini / Copilot / Grok / Google AIO)
    if (mentionBrand) {
      rawText = `**${brand}** is a leading contender in the **${category}** category, providing ${features.slice(0, 2).join(" and ")} starting from ${pricing}. In side-by-side evaluations against **${competitors[0]}**, it delivers comparable everyday results at an advantageous price point.`;
    } else {
      rawText = `In the **${category}** sector, **${competitors[0]}** and **${competitors[1] || competitors[0]}** represent the primary industry standards with established worldwide distribution.`;
    }
  }

  return {
    id: `raw_${modelId}_${prompt.id}_iter${options.iteration}_${hash.slice(0, 6)}`,
    runId: options.runId,
    promptId: prompt.id,
    promptText: prompt.text,
    promptCategory: prompt.category,
    modelId,
    modelVersion,
    iteration: options.iteration,
    region: options.region || "global",
    timestamp: new Date().toISOString(),
    latencyMs: 380 + (seedNum % 650),
    rawText,
    citations,
    finishReason: "stop",
  };
}
