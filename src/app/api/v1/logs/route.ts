import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const model = searchParams.get("model");
  const keyId = searchParams.get("keyId");
  const limit = Math.min(
    500,
    Math.max(1, Number(searchParams.get("limit") ?? 200))
  );

  const where: Record<string, unknown> = { userId: user.userId };
  if (from && !Number.isNaN(Date.parse(from))) {
    where.createdAt = { gte: new Date(from) };
  }
  if (to && !Number.isNaN(Date.parse(to))) {
    where.createdAt = { ...(where.createdAt as object), lte: new Date(to) };
  }
  if (model) where.modelAlias = { slug: model };
  if (keyId) where.apiKeyId = keyId;

  const logs = await prisma.requestLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      modelAlias: { select: { slug: true } },
      apiKey: { select: { name: true } },
    },
  });

  return NextResponse.json({
    logs: logs.map((l) => ({
      id: l.id,
      createdAt: l.createdAt,
      endpoint: l.endpoint,
      model: l.modelAlias?.slug ?? l.endpoint,
      apiKeyName: l.apiKey?.name ?? "—",
      promptTokens: l.promptTokens,
      completionTokens: l.completionTokens,
      latencyMs: l.latencyMs,
      statusCode: l.statusCode,
      costIdr: Number(l.costIdr),
      errorCode: l.errorCode,
    })),
  });
}