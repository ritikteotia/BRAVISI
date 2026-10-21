import {
  type BuyerPrompt,
  type EntityProfile,
  type LlmModelId,
  type RawLlmResponse,
} from "../schemas";

export interface ProviderQueryOptions {
  runId: string;
  iteration: number;
  region?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface LlmProviderAdapter {
  readonly modelId: LlmModelId;
  readonly modelName: string;
  readonly provider: string;
  readonly modelVersion: string;

  /**
   * Returns true if valid API credentials exist in environment variables.
   */
  isConfigured(): boolean;

  /**
   * Estimated cost in USD for running promptCount prompts with N iterations.
   */
  estimateCost(promptCount: number, iterations: number): number;

  /**
   * Query the LLM through its official API (or calibrated fallback if unconfigured).
   */
  query(
    prompt: BuyerPrompt,
    options: ProviderQueryOptions,
    entityProfile?: EntityProfile
  ): Promise<RawLlmResponse>;
}
