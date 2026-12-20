import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const days = Math.min(90, Math.max(1, Number(searchParams.get("days") ?? 7)));
  const since = new Date(Date.now() - days * 86400_000);

  const [dailyRaw, totalAgg, recent] = await Promise.all([
    prisma.requestLog.groupBy({
      by: ["createdAt"],
      _count: { _all: true },
      _sum: {
        promptTokens: true,
        completionTokens: true,
        costIdr: true,
      },
      where: { userId: user.userId, createdAt: { gte: since } },
    }),
    prisma.requestLog.aggregate({
      _count: { _all: true },
      _sum: { promptTokens: true, completionTokens: true, costIdr: true },
      where: { userId: user.userId, createdAt: { gte: since } },
    }),
    prisma.requestLog.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { modelAlias: { select: { slug: true } } },
    }),
  ]);

  const byDay = new Map<
    string,
    { date: string; requests: number; tokens: number; costIdr: number }
  >();
  for (const row of dailyRaw) {
    const date = row.createdAt.toISOString().slice(0, 10);
    const cur = byDay.get(date) ?? { date, requests: 0, tokens: 0, costIdr: 0 };
    cur.requests += row._count._all;
    cur.tokens += (row._sum.promptTokens ?? 0) + (row._sum.completionTokens ?? 0);
    cur.costIdr += Number(row._sum.costIdr ?? 0);
    byDay.set(date, cur);
  }

  return NextResponse.json({
    daily: [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
    total: {
      requests: totalAgg._count._all,
      promptTokens: totalAgg._sum.promptTokens ?? 0,
      completionTokens: totalAgg._sum.completionTokens ?? 0,
      costIdr: Number(totalAgg._sum.costIdr ?? 0),
    },
    recent: recent.map((r) => ({
      id: r.id,
      model: r.modelAlias?.slug ?? r.endpoint,
      statusCode: r.statusCode,
      costIdr: Number(r.costIdr),
      createdAt: r.createdAt,
    })),
  });
}