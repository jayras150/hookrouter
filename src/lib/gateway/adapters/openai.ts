import type { ModelConfig } from "../registry";
import { buildGuardSystemMessage } from "../identity-guard";

/** Konversi request OpenAI chat completions -> payload upstream (OpenAI-compatible). */
export function openaiChatToUpstream(
  body: Record<string, unknown>,
  model: ModelConfig
): Record<string, unknown> {
  const messages = (body.messages as Array<Record<string, unknown>>) ?? [];
  const out: Record<string, unknown> = {
    ...body,
    model: model.upstreamModel,
  };
  if (model.systemGuardEnabled) {
    out.messages = [
      { role: "system", content: buildGuardSystemMessage(model) },
      ...messages,
    ];
  }
  const maxTokens = (body.max_tokens as number) ?? model.maxOutputTokens;
  out.max_tokens = Math.min(maxTokens, model.maxOutputTokens);
  if (out.temperature == null && model.defaultTemperature != null) {
    out.temperature = model.defaultTemperature;
  }
  return out;
}

/** Konversi request OpenAI embeddings -> payload upstream. */
export function openaiEmbeddingsToUpstream(
  body: Record<string, unknown>,
  model: ModelConfig
): Record<string, unknown> {
  return { ...body, model: model.upstreamModel };
}

/** Rewrite non-stream OpenAI response (model name + usage). */
export function openaiResponseToPublic(
  json: Record<string, unknown>,
  model: ModelConfig
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...json, model: model.slug };
  if (json.usage && typeof json.usage === "object") {
    out.usage = json.usage;
  }
  return out;
}

export function extractOpenAiUsage(json: Record<string, unknown> | null): {
  promptTokens: number;
  completionTokens: number;
} | null {
  const usage = json?.usage as
    | { prompt_tokens?: number; completion_tokens?: number }
    | undefined;
  if (usage && typeof usage.prompt_tokens === "number" && typeof usage.completion_tokens === "number") {
    return { promptTokens: usage.prompt_tokens, completionTokens: usage.completion_tokens };
  }
  return null;
}