import { type BuyerPrompt, type EntityProfile, type RawLlmResponse } from "../schemas";
import type { LlmProviderAdapter, ProviderQueryOptions } from "./base";
import { generateCalibratedModelResponse } from "./simulation";

export class AnthropicAdapter implements LlmProviderAdapter {
  readonly modelId = "claude" as const;
  readonly modelName = "Claude 3.5 Sonnet";
  readonly provider = "Anthropic";
  readonly modelVersion = "claude-3-5-sonnet-20241022";

  isConfigured(): boolean {
    return !!process.env.ANTHROPIC_API_KEY;
  }

  estimateCost(promptCount: number, iterations: number): number {
    return Math.round(promptCount * iterations * 0.006 * 1000) / 1000;
  }

  async query(
    prompt: BuyerPrompt,
    options: ProviderQueryOptions,
    entityProfile?: EntityProfile
  ): Promise<RawLlmResponse> {
    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (apiKey) {
      const startTime = Date.now();
      try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: this.modelVersion,
            max_tokens: 600,
            messages: [{ role: "user", content: prompt.text }],
            temperature: 0.2 + (options.iteration - 1) * 0.15,
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (res.ok) {
          const data = await res.json();
          const latencyMs = Date.now() - startTime;
          const rawText = data.content?.[0]?.text || "";

          const citations: string[] = [];
          const urlMatches = rawText.match(/https?:\/\/[^\s)\]]+/g);
          if (urlMatches) citations.push(...urlMatches.slice(0, 4));

          return {
            id: `raw_claude_${prompt.id}_iter${options.iteration}_${Date.now().toString(36)}`,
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
            finishReason: data.stop_reason || "stop",
          };
        }
      } catch (err) {
        console.warn("[AnthropicAdapter] Anthropic API call error, falling back to calibrated generator:", err);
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
