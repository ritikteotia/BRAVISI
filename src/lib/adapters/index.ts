import {
  type BuyerPrompt,
  type EntityProfile,
  type LlmModelId,
  type RawLlmResponse,
} from "../schemas";
import type { LlmProviderAdapter } from "./base";
import { GoogleGeminiAdapter } from "./gemini";
import { OpenAiAdapter } from "./openai";
import { AnthropicAdapter } from "./claude";
import { PerplexityAdapter } from "./perplexity";
import { GrokAdapter } from "./grok";
import { CopilotAdapter } from "./copilot";
import { GoogleAioAdapter } from "./google-aio";

// ============================================================
// Model Adapter Registry
// ============================================================

const ADAPTER_INSTANCES: Record<LlmModelId, LlmProviderAdapter> = {
  gemini: new GoogleGeminiAdapter(),
  chatgpt: new OpenAiAdapter(),
  claude: new AnthropicAdapter(),
  perplexity: new PerplexityAdapter(),
  grok: new GrokAdapter(),
  copilot: new CopilotAdapter(),
  google_aio: new GoogleAioAdapter(),
};

export function getAllAdapters(): LlmProviderAdapter[] {
  return Object.values(ADAPTER_INSTANCES);
}

export function getAdapter(modelId: LlmModelId): LlmProviderAdapter {
  const adapter = ADAPTER_INSTANCES[modelId];
  if (!adapter) {
    throw new Error(`No provider adapter registered for modelId: ${modelId}`);
  }
  return adapter;
}

export function getConfiguredAdapters(): LlmProviderAdapter[] {
  return getAllAdapters().filter((a) => a.isConfigured());
}

/**
 * Pre-run Cost Estimation
 */
export function estimateTotalRunCost(
  selectedModels: LlmModelId[],
  promptCount: number,
  iterations: number
): {
  estimatedCostUsd: number;
  totalQueries: number;
  perModelEstimates: Record<LlmModelId, number>;
} {
  let totalCost = 0;
  const perModelEstimates = {} as Record<LlmModelId, number>;

  for (const modelId of selectedModels) {
    const adapter = getAdapter(modelId);
    const cost = adapter.estimateCost(promptCount, iterations);
    perModelEstimates[modelId] = cost;
    totalCost += cost;
  }

  return {
    estimatedCostUsd: Math.round(totalCost * 100) / 100,
    totalQueries: selectedModels.length * promptCount * iterations,
    perModelEstimates,
  };
}

export interface MultiModelRunOptions {
  runId: string;
  entityProfile: EntityProfile;
  prompts: BuyerPrompt[];
  selectedModels?: LlmModelId[];
  iterations?: number; // 3 to 5 runs per prompt to measure variance
  spendCapUsd?: number;
  concurrency?: number;
  onProgress?: (completed: number, total: number, currentModel: string) => void;
}

/**
 * Multi-Model Batch Crawling Pipeline
 * Runs prompts across all selected models 3 to 5 times to measure stochastic variance.
 */
export async function executeMultiModelRun(
  options: MultiModelRunOptions
): Promise<{
  rawResponses: RawLlmResponse[];
  actualCostUsd: number;
  totalQueriesExecuted: number;
}> {
  const {
    runId,
    entityProfile,
    prompts,
    selectedModels = ["chatgpt", "gemini", "claude", "perplexity"],
    iterations = 3,
    spendCapUsd = 10.0,
    concurrency = 4,
    onProgress,
  } = options;

  const activePrompts = prompts.filter((p) => p.enabled);
  const totalQueries = selectedModels.length * activePrompts.length * iterations;
  const rawResponses: RawLlmResponse[] = [];

  let accumulatedCost = 0;
  let completedQueries = 0;

  // Flatten execution queue: [{ modelId, prompt, iteration }]
  interface QueueTask {
    modelId: LlmModelId;
    prompt: BuyerPrompt;
    iteration: number;
  }

  const tasks: QueueTask[] = [];
  for (const modelId of selectedModels) {
    for (const prompt of activePrompts) {
      for (let iter = 1; iter <= iterations; iter++) {
        tasks.push({ modelId, prompt, iteration: iter });
      }
    }
  }

  // Chunk tasks by concurrency
  for (let i = 0; i < tasks.length; i += concurrency) {
    if (accumulatedCost >= spendCapUsd) {
      console.warn(`[BatchRunner] Spend cap reached ($${spendCapUsd.toFixed(2)}), ending run early.`);
      break;
    }

    const batch = tasks.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (task) => {
        const adapter = getAdapter(task.modelId);
        try {
          const res = await adapter.query(
            task.prompt,
            {
              runId,
              iteration: task.iteration,
              region: entityProfile.region,
            },
            entityProfile
          );
          return res;
        } catch (err) {
          console.error(`[BatchRunner] Error querying ${task.modelId} on prompt ${task.prompt.id}:`, err);
          return null;
        }
      })
    );

    for (const res of batchResults) {
      if (res) {
        rawResponses.push(res);
        const costPerQuery = getAdapter(res.modelId).estimateCost(1, 1);
        accumulatedCost += costPerQuery;
      }
    }

    completedQueries += batch.length;
    if (onProgress) {
      const currentModel = batch[0]?.modelId || "models";
      onProgress(completedQueries, totalQueries, currentModel);
    }
  }

  return {
    rawResponses,
    actualCostUsd: Math.round(accumulatedCost * 100) / 100,
    totalQueriesExecuted: rawResponses.length,
  };
}
