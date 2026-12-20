import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/ip";
import { authenticateApiKey } from "@/lib/gateway/api-key-auth";
import { GatewayError } from "@/lib/gateway/types";
import {
  handleChatCompletion,
  type RouterContext,
} from "@/lib/gateway/router";

async function buildContext(req: NextRequest): Promise<RouterContext> {
  const apiKeyHeader =
    req.headers.get("authorization") ?? req.headers.get("x-api-key");
  const clientIp = getClientIp(req);
  const auth = await authenticateApiKey(apiKeyHeader, clientIp);
  if (!auth) {
    throw new GatewayError(
      "INVALID_API_KEY",
      "API key tidak valid, revoked, atau tidak diizinkan dari IP ini.",
      401
    );
  }
  return { auth, apiKeyHeader: apiKeyHeader ?? "", clientIp };
}

function toGatewayError(e: unknown): GatewayError {
  if (e instanceof GatewayError) return e;
  return new GatewayError(
    "INTERNAL_ERROR",
    `Terjadi kesalahan internal: ${(e as Error).message}`,
    500
  );
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await buildContext(req);
    return await handleChatCompletion(req, ctx);
  } catch (e) {
    const err = toGatewayError(e);
    return NextResponse.json({ error: err.toJSON() }, { status: err.status });
  }
}