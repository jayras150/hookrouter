import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const days = Math.min(90, Math.max(1, Number(searchParams.get("days") ?? 7)));

  const since = new Date(Date.now() - days * 86400_000);

  // Per-hari agregasi.
  const daily = await prisma.requestLog.groupBy({
    by: ["createdAt", "statusCode"],
    _count: { _all: true },
    _sum: { promptTokens: true, completionTokens: true, costIdr: true },
    where: { createdAt: { gte: since } },
  });

  const byDay = new Map<
    string,
    {
      date: string;
      requests: number;
      errors: number;
      promptTokens: number;
      completionTokens: number;
      costIdr: number;
    }
  >();
  for (const row of daily) {
    const date = row.createdAt.toISOString().slice(0, 10);
    const cur = byDay.get(date) ?? {
      date,
      requests: 0,
      errors: 0,
      promptTokens: 0,
      completionTokens: 0,
      costIdr: 0,
    };
    cur.requests += row._count._all;
    if (row.statusCode >= 400) cur.errors += row._count._all;
    cur.promptTokens += row._sum.promptTokens ?? 0;
    cur.completionTokens += row._sum.completionTokens ?? 0;
    cur.costIdr += Number(row._sum.costIdr ?? 0);
    byDay.set(date, cur);
  }

  // Teratas per model.
  const byModelRaw = await prisma.requestLog.groupBy({
    by: ["modelAliasId"],
    _count: { _all: true },
    _sum: { costIdr: true, promptTokens: true, completionTokens: true },
    where: { createdAt: { gte: since } },
    orderBy: { _count: { modelAliasId: "desc" } },
    take: 10,
  });
  const modelIds = byModelRaw
    .map((r) => r.modelAliasId)
    .filter((x): x is string => Boolean(x));
  const models = await prisma.modelAlias.findMany({
    where: { id: { in: modelIds } },
    select: { id: true, slug: true },
  });
  const modelMap = new Map(models.map((m) => [m.id, m.slug]));

  const byModel = byModelRaw
    .map((r) => ({
      slug: r.modelAliasId ? modelMap.get(r.modelAliasId) ?? "—" : "—",
      requests: r._count._all,
      costIdr: Number(r._sum.costIdr ?? 0),
      promptTokens: r._sum.promptTokens ?? 0,
      completionTokens: r._sum.completionTokens ?? 0,
    }))
    .filter((m) => m.slug !== "—");

  return NextResponse.json({
    daily: [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
    byModel,
  });
}