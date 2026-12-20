/**
 * SSE rewriter: parse baris `data: {...}` dari streaming upstream
 * dan memperbaiki metadata response agar konsisten dengan model alias
 * publik (tidak membocorkan nama model asli), plus mempropagasi usage.
 *
 * Generik: fungsi transform menerima (id, event, data-parsed, raw) dan
 * mengembalikan data baru (atau null untuk drop baris).
 */

export interface SseChunk {
  id?: string;
  event?: string;
  data?: string;
}

export function parseSseLine(line: string): SseChunk | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith(":")) return null;
  const idx = trimmed.indexOf(":");
  if (idx === -1) return { data: trimmed };
  const field = trimmed.slice(0, idx);
  const value = trimmed.slice(idx + 1).replace(/^ /, "");
  if (field === "data") return { data: value };
  if (field === "id") return { id: value };
  if (field === "event") return { event: value };
  return null;
}

export function formatSseChunk(chunk: SseChunk): string {
  const lines: string[] = [];
  if (chunk.id) lines.push(`id: ${chunk.id}`);
  if (chunk.event) lines.push(`event: ${chunk.event}`);
  lines.push(`data: ${chunk.data ?? ""}`);
  return lines.join("\n") + "\n\n";
}

export interface SseRewriterOptions {
  /** Nama model alias yang akan ditulis ulang di chunk metadata. */
  publicModelName: string;
  /** Rewrite nama model di JSON body response (non-stream juga). */
  rewriteModelInBody?: boolean;
}

/**
 * Transform satu baris JSON data untuk OpenAI chat completion
 * (streaming chunks + chunk akhir usage).
 */
export function rewriteOpenAiChunk(
  raw: string,
  opts: SseRewriterOptions
): { data: string; usage?: { promptTokens: number; completionTokens: number } } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { data: raw };
  }

  const obj = parsed as Record<string, unknown> & {
    model?: string;
    choices?: Array<Record<string, unknown>>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  if (typeof obj.model === "string") {
    obj.model = opts.publicModelName;
  }

  const usage =
    obj.usage &&
    typeof obj.usage.prompt_tokens === "number" &&
    typeof obj.usage.completion_tokens === "number"
      ? {
          promptTokens: obj.usage.prompt_tokens,
          completionTokens: obj.usage.completion_tokens,
        }
      : undefined;

  return {
    data: JSON.stringify(obj),
    usage,
  };
}

/**
 * Transform satu baris JSON data untuk Anthropic Messages
 * (message_start dengan model, message_delta dengan usage).
 */
export function rewriteAnthropicChunk(
  raw: string,
  opts: SseRewriterOptions
): { data: string; usage?: { promptTokens: number; completionTokens: number } } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { data: raw };
  }

  const obj = parsed as Record<string, unknown> & {
    type?: string;
    message?: { model?: string };
    usage?: { input_tokens?: number; output_tokens?: number };
  };

  if (obj.type === "message_start" && obj.message?.model) {
    obj.message.model = opts.publicModelName;
  }

  const usage =
    obj.usage &&
    typeof obj.usage.input_tokens === "number" &&
    typeof obj.usage.output_tokens === "number"
      ? {
          promptTokens: obj.usage.input_tokens,
          completionTokens: obj.usage.output_tokens,
        }
      : undefined;

  return {
    data: JSON.stringify(obj),
    usage,
  };
}

/**
 * Sanitasi delta konten: mendeteksi bocoran identitas/model pada teks
 * yang di-stream dan menimpanya dengan template (untuk OpenAI delta.content
 * dan Anthropic content_block_delta.text).
 */
export function sanitizeDeltaText(text: string): string {
  const leak =
    /\b(saya (adalah|ini) (model|ai)|i am (a|the) (model|ai)|upstage|solar\s*\d|claude-|gpt-\d)/i.test(
      text
    );
  if (leak) {
    return "[konten disaring]";
  }
  return text;
}