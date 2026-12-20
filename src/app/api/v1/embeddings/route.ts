import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/ip";
import { authenticateApiKey } from "@/lib/gateway/api-key-auth";
import { GatewayError } from "@/lib/gateway/types";
import { handleEmbeddings } from "@/lib/gateway/router";

export async function POST(req: NextRequest) {
  try {
    const apiKeyHeader =
      req.headers.get("authorization") ?? req.headers.get("x-api-key");
    const clientIp = getClientIp(req);
    const auth = await authenticateApiKey(apiKeyHeader, clientIp);
    if (!auth) {
      throw new GatewayError("INVALID_API_KEY", "API key tidak valid.", 401);
    }
    return await handleEmbeddings(req, { auth, apiKeyHeader: apiKeyHeader ?? "", clientIp });
  } catch (e) {
    const err = e instanceof GatewayError ? e : new GatewayError("INTERNAL_ERROR", "Kesalahan internal", 500);
    return NextResponse.json({ error: err.toJSON() }, { status: err.status });
  }
}