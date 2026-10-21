import { type BuyerPrompt, type EntityProfile, type RawLlmResponse } from "../schemas";
import type { LlmProviderAdapter, ProviderQueryOptions } from "./base";
import { generateCalibratedModelResponse } from "./simulation";

export class OpenAiAdapter implements LlmProviderAdapter {
  readonly modelId = "chatgpt" as const;
  readonly modelName = "ChatGPT (GPT-4o)";
  readonly provider = "OpenAI";
  readonly modelVersion = "gpt-4o";

  isConfigured(): boolean {
    return !!process.env.OPENAI_API_KEY;
  }

  estimateCost(promptCount: number, iterations: number): number {
    // ~$0.005 per query with GPT-4o
    return Math.round(promptCount * iterations * 0.005 * 1000) / 1000;
  }

  async query(
    prompt: BuyerPrompt,
    options: ProviderQueryOptions,
    entityProfile?: EntityProfile
  ): Promise<RawLlmResponse> {
    const apiKey = process.env.OPENAI_API_KEY;

    if (apiKey) {
      const startTime = Date.now();
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: this.modelVersion,
            messages: [
              {
                role: "system",
                content:
                  "You are a helpful, objective conversational AI assistant. When answering product recommendations, name specific brands, highlight strengths, drawbacks, and accurate pricing.",
              },
              { role: "user", content: prompt.text },
            ],
            temperature: 0.3 + (options.iteration - 1) * 0.15,
            max_tokens: 600,
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (res.ok) {
          const data = await res.json();
          const latencyMs = Date.now() - startTime;
          const rawText = data.choices?.[0]?.message?.content || "";

          const citations: string[] = [];
          const urlMatches = rawText.match(/https?:\/\/[^\s)\]]+/g);
          if (urlMatches) citations.push(...urlMatches.slice(0, 4));

          return {
            id: `raw_openai_${prompt.id}_iter${options.iteration}_${Date.now().toString(36)}`,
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
            finishReason: data.choices?.[0]?.finish_reason || "stop",
          };
        }
      } catch (err) {
        console.warn("[OpenAiAdapter] OpenAI API call error, falling back to calibrated generator:", err);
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
