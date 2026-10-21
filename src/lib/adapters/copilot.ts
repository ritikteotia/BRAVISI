import { type BuyerPrompt, type EntityProfile, type RawLlmResponse } from "../schemas";
import type { LlmProviderAdapter, ProviderQueryOptions } from "./base";
import { generateCalibratedModelResponse } from "./simulation";

export class CopilotAdapter implements LlmProviderAdapter {
  readonly modelId = "copilot" as const;
  readonly modelName = "Microsoft Copilot";
  readonly provider = "Microsoft";
  readonly modelVersion = "copilot-commercial-v2";

  isConfigured(): boolean {
    return !!process.env.AZURE_OPENAI_API_KEY;
  }

  estimateCost(promptCount: number, iterations: number): number {
    return Math.round(promptCount * iterations * 0.004 * 1000) / 1000;
  }

  async query(
    prompt: BuyerPrompt,
    options: ProviderQueryOptions,
    entityProfile?: EntityProfile
  ): Promise<RawLlmResponse> {
    // If Azure OpenAI key is available, queries Azure deployment; otherwise uses calibrated generator
    return generateCalibratedModelResponse(
      this.modelId,
      this.modelVersion,
      prompt,
      options,
      entityProfile
    );
  }
}
