import type { ModelConfig } from "../registry";
import { buildGuardSystemMessage } from "../identity-guard";
import { formatSseChunk } from "../sse-rewrite";

/**
 * Konversi request Anthropic Messages -> payload upstream (OpenAI-compatible).
 * Anthropic: { model, max_tokens, messages: [{role, content}], system?, temperature? }
 * OpenAI:    { model, messages: [{role, content}], max_tokens, temperature? }
 */
export function anthropicToUpstream(
  body: Record<string, unknown>,
  model: ModelConfig
): Record<string, unknown> {
  const anonMessages = (body.messages as Array<Record<string, unknown>>) ?? [];
  const system = body.system;

  const messages: Record<string, unknown>[] = [];
  if (model.systemGuardEnabled) {
    messages.push({ role: "system", content: buildGuardSystemMessage(model) });
  }
  if (typeof system === "string") {
    messages.push({ role: "system", content: system });
  } else if (Array.isArray(system)) {
    messages.push({ role: "system", content: system.map((s) => s.text ?? "").join("\n") });
  }

  for (const m of anonMessages) {
    const role = m.role === "assistant" ? "assistant" : "user";
    messages.push({ role, content: normalizeAnthropicContent(m.content) });
  }

  const out: Record<string, unknown> = {
    model: model.upstreamModel,
    messages,
  };
  const maxTokens = (body.max_tokens as number) ?? model.maxOutputTokens;
  out.max_tokens = Math.min(maxTokens, model.maxOutputTokens);
  if (body.temperature != null) out.temperature = body.temperature;
  else if (model.defaultTemperature != null) out.temperature = model.defaultTemperature;
  return out;
}

function normalizeAnthropicContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((b) =>
        b?.type === "text" ? String(b.text ?? "") : "[gambar]"
      )
      .join("\n");
  }
  return String(content ?? "");
}

/** Konversi non-stream OpenAI response -> Anthropic response. */
export function openAiResponseToAnthropic(
  json: Record<string, unknown>,
  model: ModelConfig
): Record<string, unknown> {
  const choice = (json.choices as Array<{
    message?: { content?: string };
    text?: string;
    finish_reason?: string | null;
  }>)?.[0];
  const usage = json.usage as
    | { prompt_tokens?: number; completion_tokens?: number }
    | undefined;
  const content = String(
    choice?.message?.content ?? choice?.text ?? ""
  );
  return {
    id: String(json.id ?? `msg_${Date.now()}`),
    type: "message",
    role: "assistant",
    model: model.slug,
    content: [
      {
        type: "text",
        text: content,
      },
    ],
    stop_reason: choice?.finish_reason ?? "end_turn",
    stop_sequence: null,
    usage: {
      input_tokens: usage?.prompt_tokens ?? 0,
      output_tokens: usage?.completion_tokens ?? 0,
    },
  };
}

/**
 * Transformasi SSE OpenAI (upstream) -> SSE Anthropic (outbound).
 * Memetakan chat.completion.chunk ke message_start/content_block_delta/...
 */
export function* openAiChunksToAnthropicSse(
  rawLine: string,
  model: ModelConfig,
  buf: { started: boolean; stopped?: boolean }
): Generator<string> {
  if (!rawLine.trim() || rawLine.trim().startsWith(":")) return;
  const payload = rawLine.trim().replace(/^data:\s*/, "");
  if (payload === "[DONE]") {
    if (buf.stopped) return;
    buf.stopped = true;
    yield formatSseChunk({ event: "message_stop", data: "{}" });
    return;
  }

  let chunk: unknown;
  try {
    chunk = JSON.parse(payload);
  } catch {
    return;
  }

  const obj = chunk as Record<string, unknown> & {
    choices?: Array<{
      delta?: { role?: string; content?: string };
      finish_reason?: string | null;
    }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  if (!buf.started) {
    buf.started = true;
    yield formatSseChunk({
      event: "message_start",
      data: JSON.stringify({
        type: "message_start",
        message: {
          id: `msg_${Date.now()}`,
          type: "message",
          role: "assistant",
          model: model.slug,
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage: { input_tokens: 0, output_tokens: 0 },
        },
      }),
    });
    yield formatSseChunk({
      event: "content_block_start",
      data: JSON.stringify({
        type: "content_block_start",
        index: 0,
        content_block: { type: "text", text: "" },
      }),
    });
  }

  const deltaText = obj.choices?.[0]?.delta?.content ?? "";
  if (deltaText) {
    yield formatSseChunk({
      event: "content_block_delta",
      data: JSON.stringify({
        type: "content_block_delta",
        index: 0,
        delta: { type: "text_delta", text: deltaText },
      }),
    });
  }

  const finish = obj.choices?.[0]?.finish_reason;
  if (finish && !buf.stopped) {
    buf.stopped = true;
    yield formatSseChunk({
      event: "content_block_stop",
      data: JSON.stringify({ type: "content_block_stop", index: 0 }),
    });
    const usage = obj.usage;
    yield formatSseChunk({
      event: "message_delta",
      data: JSON.stringify({
        type: "message_delta",
        delta: { stop_reason: finish === "stop" ? "end_turn" : finish },
        usage: {
          output_tokens: usage?.completion_tokens ?? 0,
        },
      }),
    });
    yield formatSseChunk({ event: "message_stop", data: "{}" });
  }
}