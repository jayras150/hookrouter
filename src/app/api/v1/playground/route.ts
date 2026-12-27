import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateClientApiKey } from "@/lib/crypto";
import {
  handleChatCompletion,
  type RouterContext,
} from "@/lib/gateway/router";
import { NextRequest } from "next/server";

/**
 * Playground: panggil gateway memakai key sesi (client dashboard).
 * Key dibuat one-time per session → semua request playground dibebankan
 * ke user yang login (data isolation & audit tetap jalan via RequestLog).
 */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as {
    model?: string;
    messages?: unknown[];
    temperature?: number;
    maxTokens?: number;
    stream?: boolean;
  } | null;
  if (!body?.model || !Array.isArray(body.messages)) {
    return NextResponse.json({ error: "Parameter tidak lengkap" }, { status: 400 });
  }

  // Buat API key sementara milik user (hash disimpan, plain hanya untuk request ini).
  const { plain, hash, prefix } = generateClientApiKey();
  const tempKey = await prisma.apiKey.create({
    data: {
      userId: user.userId,
      name: "__playground__",
      keyHash: hash,
      keyPrefix: prefix,
      expiresAt: new Date(Date.now() + 60_000), // 1 menit
    },
  });

  // Repoint request body ke si user via proxy context (session token bertindak sebagai API key).
  const proxiedReq = new Request(req.url, {
    method: "POST",
    headers: {
      ...Object.fromEntries(req.headers),
      authorization: `Bearer ${plain}`,
    },
    body: JSON.stringify({
      model: body.model,
      messages: body.messages,
      temperature: body.temperature,
      max_tokens: body.maxTokens,
      stream: body.stream ?? false,
    }),
  }) as NextRequest;

  const ctx: RouterContext = {
    auth: { userId: user.userId, apiKeyId: tempKey.id, name: "__playground__" },
    apiKeyHeader: `Bearer ${plain}`,
    clientIp: null,
  };

  try {
    return await handleChatCompletion(proxiedReq, ctx);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memanggil model.";
    return NextResponse.json({ error: { message } }, { status: 502 });
  } finally {
    // Revoke key sementara setelah request selesai (best-effort).
    prisma.apiKey
      .delete({ where: { id: tempKey.id } })
      .catch(() => {});
  }
}