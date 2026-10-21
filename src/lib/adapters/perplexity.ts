import { type BuyerPrompt, type EntityProfile, type RawLlmResponse } from "../schemas";
import type { LlmProviderAdapter, ProviderQueryOptions } from "./base";
import { generateCalibratedModelResponse } from "./simulation";

export class PerplexityAdapter implements LlmProviderAdapter {
  readonly modelId = "perplexity" as const;
  readonly modelName = "Perplexity Sonar";
  readonly provider = "Perplexity";
  readonly modelVersion = "sonar";

  isConfigured(): boolean {
    return !!process.env.PERPLEXITY_API_KEY;
  }

  estimateCost(promptCount: number, iterations: number): number {
    return Math.round(promptCount * iterations * 0.005 * 1000) / 1000;
  }

  async query(
    prompt: BuyerPrompt,
    options: ProviderQueryOptions,
    entityProfile?: EntityProfile
  ): Promise<RawLlmResponse> {
    const apiKey = process.env.PERPLEXITY_API_KEY;

    if (apiKey) {
      const startTime = Date.now();
      try {
        const res = await fetch("https://api.perplexity.ai/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: this.modelVersion,
            messages: [{ role: "user", content: prompt.text }],
            temperature: 0.2 + (options.iteration - 1) * 0.15,
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (res.ok) {
          const data = await res.json();
          const latencyMs = Date.now() - startTime;
          const rawText = data.choices?.[0]?.message?.content || "";
          const citations: string[] = Array.isArray(data.citations) ? data.citations : [];

          return {
            id: `raw_perplexity_${prompt.id}_iter${options.iteration}_${Date.now().toString(36)}`,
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
            rawText,
            citations,
            finishReason: "stop",
          };
        }
      } catch (err) {
        console.warn("[PerplexityAdapter] Perplexity API error, falling back to calibrated generator:", err);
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
