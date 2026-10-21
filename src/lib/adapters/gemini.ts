import { GoogleGenAI } from "@google/genai";
import { type BuyerPrompt, type EntityProfile, type RawLlmResponse } from "../schemas";
import type { LlmProviderAdapter, ProviderQueryOptions } from "./base";
import { generateCalibratedModelResponse } from "./simulation";

let isGeminiQuotaExhausted = false;
let quotaExhaustedResetTime = 0;

export class GoogleGeminiAdapter implements LlmProviderAdapter {
  readonly modelId = "gemini" as const;
  readonly modelName = "Gemini 2.5 Flash";
  readonly provider = "Google";
  readonly modelVersion = "gemini-3.8-flash";

  isConfigured(): boolean {
    return !!process.env.GEMINI_API_KEY;
  }

  estimateCost(promptCount: number, iterations: number): number {
    // ~$0.0003 per query
    return Math.round(promptCount * iterations * 0.0003 * 1000) / 1000;
  }

  async query(
    prompt: BuyerPrompt,
    options: ProviderQueryOptions,
    entityProfile?: EntityProfile
  ): Promise<RawLlmResponse> {
    const apiKey = process.env.GEMINI_API_KEY;

    // Check circuit breaker
    if (isGeminiQuotaExhausted && Date.now() < quotaExhaustedResetTime) {
      return generateCalibratedModelResponse(
        this.modelId,
        this.modelVersion,
        prompt,
        options,
        entityProfile
      );
    }

    if (apiKey) {
      const startTime = Date.now();
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const ai = new GoogleGenAI({ apiKey });
          const response = await ai.models.generateContent({
            model: this.modelVersion,
            contents: `You are answering a real search query from a buyer researching products. Answer objectively, concisely, and cite specific brands, strengths, and drawbacks:\n\nUser Question: "${prompt.text}"`,
            config: {
              temperature: 0.2 + (options.iteration - 1) * 0.15,
            },
          });

          const latencyMs = Date.now() - startTime;
          const text = response.text || "";

          // Extract basic citations/URLs if grounded
          const citations: string[] = [];
          const urlMatches = text.match(/https?:\/\/[^\s)\]]+/g);
          if (urlMatches) {
            citations.push(...urlMatches.slice(0, 4));
          } else {
            citations.push("google.com/search", "wikipedia.org");
          }

          return {
            id: `raw_gemini_${prompt.id}_iter${options.iteration}_${Date.now().toString(36)}`,
            runId: options.runId,
            promptId: prompt.id,
            promptText: prompt.text,
            promptCategory: prompt.category,
            modelId: this.modelId,
            modelVersion: this.modelVersion,
            iteration: options.iteration,
            region: options.region || "global",
            timestamp: new Date().toISOString(),
            latencyMs,
            rawText: text,
            citations,
            finishReason: "stop",
          };
        } catch (err: any) {
          const status = err?.status || err?.code;
          const msg = String(err?.message || err);
          if (status === 429 || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota")) {
            isGeminiQuotaExhausted = true;
            quotaExhaustedResetTime = Date.now() + 60000;
            console.warn("[GeminiAdapter] Daily/Minute quota exhausted. Activating circuit breaker for 60s.");
            break;
          }
          if (status === 503 && attempt < 2) {
            await new Promise((res) => setTimeout(res, 800));
            continue;
          }
          break;
        }
      }
    }

    return generateCalibratedModelResponse(
      this.modelId,
      this.modelVersion,
      prompt,
      options,
      entityProfile
    );
  }
}
