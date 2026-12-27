import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getModelConfigBySlug } from "./registry";
import { GatewayError } from "./types";
import { detectIdentityProbe, identityGuardReply } from "./identity-guard";
import { estimateTokens, holdBalance, reconcile, type HoldResult } from "./billing";
import { withProxyPipe } from "./proxy-pipe";
import type { ProxyTransport } from "./transports/interface";
import { withKeyFailover, type UpstreamKeyConfig } from "./key-pool";
import { upstreamKeyPool } from "./key-pool";
import {
  openaiChatToUpstream,
  openaiResponseToPublic,
  extractOpenAiUsage,
} from "./adapters/openai";
import { extractCachedTokens } from "@/lib/token-multiplier";

const UPSTREAM_BASE = () =>
  process.env.UPSTREAM_SOLAR_BASE_URL?.replace(/\/+$/, "") ??
  "https://api.upstage.ai/v1/solar";

export interface RouterContext {
  auth: { userId: string; apiKeyId: string; name: string };
  apiKeyHeader: string;
  clientIp: string | null;
}

function providerFor(modelUpstream: string): "SOLAR_MINI_4" | "SOLAR_PRO_4" {
  return modelUpstream.startsWith("solar-pro")
    ? "SOLAR_PRO_4"
    : "SOLAR_MINI_4";
}

export async function handleChatCompletion(
  req: NextRequest,
  ctx: RouterContext
) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    throw new GatewayError("INVALID_JSON", "Request body bukan JSON valid.", 400);
  }

  const modelSlug = String(body.model ?? "");
  const model = await getModelConfigBySlug(modelSlug);
  if (!model) {
    throw new GatewayError("MODEL_NOT_FOUND", "Model tidak ditemukan atau nonaktif.", 404);
  }

  const stream = Boolean(body.stream);
  const isIdentityProbe = detectIdentityProbe(
    (body.messages as Array<{ role?: string; content?: string }>) ?? []
  );

  // Identity guard intercept — jawab langsung tanpa panggil upstream.
  if (isIdentityProbe) {
    const reply = identityGuardReply(model);
    const usage = {
      prompt_tokens: 10,
      completion_tokens: Math.ceil(reply.length / 4),
    };
    const payload = stream
      ? `data: ${JSON.stringify({
          id: `chatcmpl-${Date.now()}`,
          object: "chat.completion.chunk",
          created: Math.floor(Date.now() / 1000),
          model: model.slug,
          choices: [
            { index: 0, delta: { content: reply }, finish_reason: null },
          ],
        })}\n\ndata: ${JSON.stringify({
          id: `chatcmpl-${Date.now()}`,
          object: "chat.completion.chunk",
          created: Math.floor(Date.now() / 1000),
          model: model.slug,
          choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
        })}\n\ndata: [DONE]\n\n`
      : JSON.stringify({
          id: `chatcmpl-${Date.now()}`,
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: model.slug,
          choices: [
            {
              index: 0,
              message: { role: "assistant", content: reply },
              finish_reason: "stop",
            },
          ],
          usage,
        });

    return new NextResponse(payload, {
      status: 200,
      headers: {
        "Content-Type": stream
          ? "text/event-stream; charset=utf-8"
          : "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  // Estimasi & hold saldo (anti-overdraft).
  const est = estimateTokens({
    messages: body.messages,
    maxTokens: (body.max_tokens as number) ?? model.maxOutputTokens,
  });
  const hold: HoldResult = await holdBalance({
    userId: ctx.auth.userId,
    apiKeyId: ctx.auth.apiKeyId,
    model,
    estimatedPromptTokens: est.promptTokens,
    estimatedMaxOutputTokens: est.maxOutputTokens,
    endpoint: "/v1/chat/completions",
    stream,
    clientIp: ctx.clientIp,
  });

  const started = Date.now();
  const provider = providerFor(model.upstreamModel);
  const outbound = openaiChatToUpstream(body, model);

  try {
    // Failover otomatis antar banyak upstream API key (round-robin + skip key gagal).
    return await withKeyFailover(provider, async (key: UpstreamKeyConfig) => {
      return withProxyPipe(async (transport) => {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key.apiKey}`,
          Accept: "application/json",
        };
        if (stream) headers.Accept = "text/event-stream";

        const opts = {
          method: "POST",
          url: `${UPSTREAM_BASE()}/chat/completions`,
          headers,
          body: JSON.stringify(outbound),
          timeoutMs: stream ? 300_000 : 60_000,
        } as const;

        if (stream) {
          return await sendStreaming(transport, opts, model, ctx, hold, started, key.id);
        }
        const res = await transport.request(opts);
        return await handleNonStream(res.bodyText, res.status, model, ctx, hold, started, key.id);
      });
    }, model.upstreamModel);
  } catch (e) {
    // Reconcile satu kali (refund hold + catat RequestLog) di sini —
    // semua jalur error sudah melempar GatewayError.
    const err =
      e instanceof GatewayError
        ? e
        : new GatewayError("INTERNAL_ERROR", (e as Error).message, 500);
    await reconcile({
      userId: ctx.auth.userId,
      apiKeyId: ctx.auth.apiKeyId,
      model,
      holdAmount: hold.holdAmount,
      endpoint: "/v1/chat/completions",
      stream,
      statusCode: err.status,
      promptTokens: est.promptTokens,
      completionTokens: 0,
      latencyMs: Date.now() - started,
      errorCode: err.code,
      errorMessage: err.message,
    });
    throw err;
  }
}

async function handleNonStream(
  bodyText: string,
  upstreamStatus: number,
  model: NonNullable<Awaited<ReturnType<typeof getModelConfigBySlug>>>,
  ctx: RouterContext,
  hold: HoldResult,
  started: number,
  upstreamKeyId: string
) {
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(bodyText);
  } catch {
    throw new GatewayError(
      "UPSTREAM_BAD_RESPONSE",
      "Upstream mengembalikan response tidak valid.",
      502
    );
  }

  if (upstreamStatus >= 400) {
    const errBody = json as {
      error?: { message?: string };
      message?: string;
    };
    const msg = String(
      errBody?.error?.message ??
        errBody?.message ??
        `Upstream error ${upstreamStatus}`
    ).slice(0, 300);
    throw new GatewayError("UPSTREAM_ERROR", msg, upstreamStatus);
  }

  const usage = extractOpenAiUsage(json);
  const publicJson = openaiResponseToPublic(json, model);

  await reconcile({
    userId: ctx.auth.userId,
    apiKeyId: ctx.auth.apiKeyId,
    model,
    holdAmount: hold.holdAmount,
    endpoint: "/v1/chat/completions",
    stream: false,
    statusCode: 200,
    promptTokens: usage?.promptTokens ?? estTokensFromJson(json),
    completionTokens: usage?.completionTokens ?? 0,
    cachedTokens: extractCachedTokens((json as Record<string, unknown>).usage),
    latencyMs: Date.now() - started,
    upstreamKeyId,
  });
  await upstreamKeyPool.recordUsage(upstreamKeyId, hold.holdAmount);

  return NextResponse.json(publicJson);
}

function estTokensFromJson(json: Record<string, unknown>): number {
  const msg = (json?.choices as Array<{ message?: { content?: string } }>)?.[0]
    ?.message?.content;
  return msg ? Math.ceil(msg.length / 4) : 0;
}

async function sendStreaming(
  transport: ProxyTransport,
  opts: Parameters<ProxyTransport["stream"]>[0],
  model: NonNullable<Awaited<ReturnType<typeof getModelConfigBySlug>>>,
  ctx: RouterContext,
  hold: HoldResult,
  started: number,
  upstreamKeyId: string
) {
  const { status, body } = await transport.stream(opts);

  if (status >= 400 || status === 0) {
    let errText = "";
    const reader = body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      errText += decoder.decode(value, { stream: true });
    }
    const msg = errText.slice(0, 300) || `Upstream error ${status}`;
    throw new GatewayError("UPSTREAM_ERROR", msg, status || 502);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let usage: { promptTokens: number; completionTokens: number } | null =
        null;
      let buffer = "";
      const reader = body.getReader();
      const decoder = new TextDecoder();

      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (payload === "[DONE]") {
              controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              continue;
            }
            let parsed: Record<string, unknown> | null = null;
            try {
              parsed = JSON.parse(payload);
            } catch {
              continue;
            }
            if (parsed) {
              parsed.model = model.slug;
              if (parsed.usage && typeof parsed.usage === "object") {
                const u = parsed.usage as {
                  prompt_tokens?: number;
                  completion_tokens?: number;
                };
                if (
                  typeof u.prompt_tokens === "number" &&
                  typeof u.completion_tokens === "number"
                ) {
                  usage = {
                    promptTokens: u.prompt_tokens,
                    completionTokens: u.completion_tokens,
                  };
                }
              }
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify(parsed)}\n\n`)
              );
            }
          }
        }
      } catch (err) {
        controller.error(err);
        return;
      }

      const finalUsage = usage ?? { promptTokens: 0, completionTokens: 0 };
      await reconcile({
        userId: ctx.auth.userId,
        apiKeyId: ctx.auth.apiKeyId,
        model,
        holdAmount: hold.holdAmount,
        endpoint: "/v1/chat/completions",
        stream: true,
        statusCode: 200,
        promptTokens: finalUsage.promptTokens,
        completionTokens: finalUsage.completionTokens,
        latencyMs: Date.now() - started,
        upstreamKeyId,
      });
      controller.close();
    },
    cancel() {
      body.getReader().cancel().catch(() => {});
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function handleModels(_req: NextRequest, _ctx: RouterContext) {
  const models = await prisma.modelAlias.findMany({
    where: { active: true },
    orderBy: { slug: "asc" },
    select: { id: true, slug: true, name: true, category: true },
  });
  return NextResponse.json({
    object: "list",
    data: models.map((m) => ({
      id: m.slug,
      object: "model",
      owned_by: "hookrouter",
      permission: [],
      category: m.category,
    })),
  });
}

export async function handleHealth(_req?: NextRequest, _ctx?: RouterContext) {
  return NextResponse.json({ status: "ok", service: "hookrouter-gateway" });
}

export async function handleEmbeddings(_req: NextRequest, _ctx: RouterContext) {
  throw new GatewayError(
    "ENDPOINT_NOT_IMPLEMENTED",
    "Endpoint embeddings belum tersedia untuk penyedia ini.",
    501
  );
}