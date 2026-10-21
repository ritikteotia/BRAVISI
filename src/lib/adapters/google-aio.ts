import { type BuyerPrompt, type EntityProfile, type RawLlmResponse } from "../schemas";
import type { LlmProviderAdapter, ProviderQueryOptions } from "./base";
import { generateCalibratedModelResponse } from "./simulation";

export class GoogleAioAdapter implements LlmProviderAdapter {
  readonly modelId = "google_aio" as const;
  readonly modelName = "Google AI Overviews";
  readonly provider = "Google";
  readonly modelVersion = "search-sge-v1";

  isConfigured(): boolean {
    return !!process.env.GOOGLE_SEARCH_API_KEY;
  }

  estimateCost(promptCount: number, iterations: number): number {
    return Math.round(promptCount * iterations * 0.003 * 1000) / 1000;
  }

  async query(
    prompt: BuyerPrompt,
    options: ProviderQueryOptions,
    entityProfile?: EntityProfile
  ): Promise<RawLlmResponse> {
    return generateCalibratedModelResponse(
      this.modelId,
      this.modelVersion,
      prompt,
      options,
      entityProfile
    );
  }
}
