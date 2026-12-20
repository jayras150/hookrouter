import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Export CSV request logs milik user (data isolation per tenant). */
export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const model = searchParams.get("model");
  const keyId = searchParams.get("keyId");
  const limit = Math.min(
    5000,
    Math.max(1, Number(searchParams.get("limit") ?? 1000))
  );

  const where: Record<string, unknown> = { userId: user.userId };
  if (from && !Number.isNaN(Date.parse(from))) where.createdAt = { gte: new Date(from) };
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

  const header = [
    "Waktu",
    "Endpoint",
    "Model",
    "API Key",
    "Token Input",
    "Token Output",
    "Latency (ms)",
    "Status",
    "Biaya (IDR)",
    "Error",
  ];
  const rows = logs.map((l) => [
    l.createdAt.toISOString(),
    l.endpoint,
    l.modelAlias?.slug ?? l.endpoint,
    l.apiKey?.name ?? "-",
    String(l.promptTokens),
    String(l.completionTokens),
    l.latencyMs == null ? "-" : String(l.latencyMs),
    String(l.statusCode),
    Number(l.costIdr).toFixed(2),
    l.errorCode ?? "-",
  ]);

  const csv = [header, ...rows]
    .map((r) =>
      r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";")
    )
    .join("\n");

  return new NextResponse("\uFEFF" + csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="hookrouter-usage-${Date.now()}.csv"`,
    },
  });
}