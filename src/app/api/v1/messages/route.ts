import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/ip";
import { authenticateApiKey } from "@/lib/gateway/api-key-auth";
import { GatewayError } from "@/lib/gateway/types";
import { withProxyPipe } from "@/lib/gateway/proxy-pipe";
import { getModelConfigBySlug } from "@/lib/gateway/registry";
import { withKeyFailover, type UpstreamKeyConfig } from "@/lib/gateway/key-pool";
import { estimateTokens, holdBalance, reconcile, type HoldResult } from "@/lib/gateway/billing";
import { detectIdentityProbe, identityGuardReply } from "@/lib/gateway/identity-guard";
import { anthropicToUpstream, openAiResponseToAnthropic, openAiChunksToAnthropicSse } from "@/lib/gateway/adapters/anthropic";
import { extractCachedTokens } from "@/lib/token-multiplier";

const UPSTREAM_BASE = () =>
  process.env.UPSTREAM_SOLAR_BASE_URL?.replace(/\/+$/, "") ??
  "https://api.upstage.ai/v1/solar";

export async function POST(req: NextRequest) {
  const apiKeyHeader = req.headers.get("authorization") ?? req.headers.get("x-api-key");
  const clientIp = getClientIp(req);
  const auth = await authenticateApiKey(apiKeyHeader, clientIp);
  if (!auth) {
    return NextResponse.json(
      { error: { code: "INVALID_API_KEY", message: "API key tidak valid.", status: 401 } },
      { status: 401 }
    );
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body bukan JSON valid.", status: 400 } },
      { status: 400 }
    );
  }

  const modelSlug = String(body.model ?? "");
  const model = await getModelConfigBySlug(modelSlug);
  if (!model) {
    return NextResponse.json(
      { error: { code: "MODEL_NOT_FOUND", message: "Model tidak ditemukan atau nonaktif.", status: 404 } },
      { status: 404 }
    );
  }

  // Identity guard — jawab langsung tanpa panggil upstream (format Anthropic).
  const messages = (body.messages as Array<Record<string, unknown>>) ?? [];
  if (detectIdentityProbe(messages)) {
    const reply = identityGuardReply(model);
    return NextResponse.json({
      id: `msg_${Date.now()}`,
      type: "message",
      role: "assistant",
      model: model.slug,
      content: [{ type: "text", text: reply }],
      stop_reason: "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 0, output_tokens: Math.ceil(reply.length / 4) },
    });
  }

  const stream = Boolean(body.stream);
  const est = estimateTokens({ messages, maxTokens: (body.max_tokens as number) ?? model.maxOutputTokens });
  const hold: HoldResult = await holdBalance({
    userId: auth.userId,
    apiKeyId: auth.apiKeyId,
    model,
    estimatedPromptTokens: est.promptTokens,
    estimatedMaxOutputTokens: est.maxOutputTokens,
    endpoint: "/v1/messages",
    stream,
    clientIp,
  });

  const provider = model.upstreamModel.startsWith("solar-pro")
    ? ("SOLAR_PRO_4" as const)
    : ("SOLAR_MINI_4" as const);
  const outbound = anthropicToUpstream(body, model);
  const started = Date.now();

  try {
    return await withKeyFailover(provider, async (key: UpstreamKeyConfig) => {
      return withProxyPipe(async (transport) => {
        const opts = {
          method: "POST",
          url: `${UPSTREAM_BASE()}/chat/completions`,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${key.apiKey}`,
            Accept: stream ? "text/event-stream" : "application/json",
          },
          body: JSON.stringify(outbound),
          timeoutMs: stream ? 300_000 : 60_000,
        } as const;

        if (stream) {
          const streamResult = await transport.stream(opts);
          if (streamResult.status >= 400) {
            const reader = streamResult.body.getReader();
            const decoder = new TextDecoder();
            let errText = "";
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              errText += decoder.decode(value, { stream: true });
            }
            throw new GatewayError(
              "UPSTREAM_ERROR",
              errText.slice(0, 300) || `Upstream error ${streamResult.status}`,
              streamResult.status || 502
            );
          }

          // Transformasi SSE OpenAI → Anthropic on-the-fly.
          const encoder = new TextEncoder();
          const buf = { started: false };
          const outStream = new ReadableStream<Uint8Array>({
            async start(controller) {
              const reader = streamResult.body.getReader();
              const decoder = new TextDecoder();
              let buffer = "";
              try {
                for (;;) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  buffer += decoder.decode(value, { stream: true });
                  const lines = buffer.split("\n");
                  buffer = lines.pop() ?? "";
                  for (const line of lines) {
                    if (!line.startsWith("data:")) continue;
                    for (const outLine of openAiChunksToAnthropicSse(line, model, buf)) {
                      controller.enqueue(encoder.encode(outLine));
                    }
                  }
                }
              } catch (err) {
                controller.error(err);
                return;
              } finally {
                await reconcile({
                  userId: auth.userId,
                  apiKeyId: auth.apiKeyId,
                  model,
                  holdAmount: hold.holdAmount,
                  endpoint: "/v1/messages",
                  stream: true,
                  statusCode: 200,
                  promptTokens: est.promptTokens,
                  completionTokens: 0,
                  latencyMs: Date.now() - started,
                  upstreamKeyId: key.id,
                });
                controller.close();
              }
            },
            cancel() {
              streamResult.body.getReader().cancel().catch(() => {});
            },
          });

          return new NextResponse(outStream, {
            status: 200,
            headers: {
              "Content-Type": "text/event-stream; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
              Connection: "keep-alive",
              "X-Accel-Buffering": "no",
            },
          });
        }

        // Non-stream.
        const res = await transport.request(opts);
        let json: Record<string, unknown> | null = null;
        try {
          json = JSON.parse(res.bodyText);
        } catch {
          /* noop */
        }
        if (res.status >= 400 || !json) {
          const msg = String(
            (json as { error?: { message?: string }; message?: string })?.error?.message ??
              (json as { message?: string })?.message ??
              `Upstream error ${res.status}`
          ).slice(0, 300);
          throw new GatewayError("UPSTREAM_ERROR", msg, res.status || 502);
        }

        const usage = (json.usage as { prompt_tokens?: number; completion_tokens?: number }) ?? undefined;
        const anthropicRes = openAiResponseToAnthropic(json, model);

        await reconcile({
          userId: auth.userId,
          apiKeyId: auth.apiKeyId,
          model,
          holdAmount: hold.holdAmount,
          endpoint: "/v1/messages",
          stream: false,
          statusCode: 200,
          promptTokens: usage?.prompt_tokens ?? est.promptTokens,
          completionTokens: usage?.completion_tokens ?? 0,
          cachedTokens: extractCachedTokens(json.usage),
          latencyMs: Date.now() - started,
          upstreamKeyId: key.id,
        });

        return NextResponse.json(anthropicRes);
      });
    }, model.upstreamModel);
  } catch (e) {
    const err =
      e instanceof GatewayError
        ? e
        : new GatewayError("INTERNAL_ERROR", (e as Error).message, 500);
    await reconcile({
      userId: auth.userId,
      apiKeyId: auth.apiKeyId,
      model,
      holdAmount: hold.holdAmount,
      endpoint: "/v1/messages",
      stream,
      statusCode: err.status,
      promptTokens: est.promptTokens,
      completionTokens: 0,
      latencyMs: Date.now() - started,
      errorCode: err.code,
      errorMessage: err.message,
    });
    return NextResponse.json({ error: err.toJSON() }, { status: err.status });
  }
}