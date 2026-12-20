import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    totalUsers,
    totalApiKeys,
    totalModels,
    totalProxies,
    totalUpstreamKeys,
    todayLogs,
    recentLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.apiKey.count(),
    prisma.modelAlias.count(),
    prisma.proxyNode.count(),
    prisma.upstreamKey.count(),
    prisma.requestLog.count({
      where: { createdAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
    }),
    prisma.requestLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: true, modelAlias: true },
    }),
  ]);

  const totalRequests = await prisma.requestLog.count();
  const totalCost = await prisma.requestLog.aggregate({
    _sum: { costIdr: true },
  });

  const logs = recentLogs.map((l) => ({
    id: l.id,
    createdAt: l.createdAt,
    user: l.user?.name ?? "—",
    model: l.modelAlias?.slug ?? l.endpoint,
    statusCode: l.statusCode,
    costIdr: Number(l.costIdr),
  }));

  return NextResponse.json({
    stats: {
      users: totalUsers,
      apiKeys: totalApiKeys,
      models: totalModels,
      proxies: totalProxies,
      upstreamKeys: totalUpstreamKeys,
      todayLogs,
      totalRequests,
      totalCostIdr: Number(totalCost._sum.costIdr ?? 0),
    },
    recentLogs: logs,
  });
}