import type { LanguageModel } from "ai";
import { IConfig } from "../../common/config.js";

/**
 * Vercel AI SDK provider seam. Exposes the model(s) the app will use for
 * generation/streaming. No model is wired yet.
 */
export interface IAiProvider {
  /** Returns the configured chat/completions model. */
  getModel(): LanguageModel;
}

/**
 * Build the AI provider.
 *
 * TODO(seam): wire a real provider model using `config.AI_PROVIDER_API_KEY`.
 * Example (once a provider package is added to the approved deps):
 *
 *   import { createOpenAI } from "@ai-sdk/openai";
 *   const openai = createOpenAI({ apiKey: config.AI_PROVIDER_API_KEY });
 *   return { getModel: () => openai("gpt-4o") };
 *
 * Downstream, this model feeds `streamText` / `generateText` from the `ai`
 * package (see modules/chat/chatController.ts).
 */
export function createAiProvider(_config: IConfig): IAiProvider {
  return {
    getModel(): LanguageModel {
      // TODO(seam): return the configured LanguageModel instead of throwing.
      throw new Error("AI provider model is not wired yet (seam): src/lib/ai/provider.ts");
    },
  };
}
