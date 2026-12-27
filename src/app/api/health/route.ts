import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const start = Date.now();
  const proxyTotal = await prisma.proxyNode.count({ where: { active: true } });
  const proxyHealthy = await prisma.proxyNode.count({ where: { active: true, status: "HEALTHY" } });
  const proxyDegraded = await prisma.proxyNode.count({ where: { active: true, status: "DEGRADED" } });
  const proxyDead = await prisma.proxyNode.count({ where: { active: true, status: { in: ["DEAD", "UNKNOWN"] } } });
  const modelTotal = await prisma.modelAlias.count({ where: { active: true } });
  const upstreamTotal = await prisma.upstreamKey.count({ where: { active: true } });
  const reqLast24h = await prisma.requestLog.count({ where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
  const appSettings = await prisma.appSettings.findUnique({ where: { id: "global" } });

  return NextResponse.json({
    status: "operational",
    uptime: Date.now() - start + "ms",
    timestamp: new Date().toISOString(),
    api: { status: "operational" },
    database: appSettings ? { status: "healthy" } : { status: "configured" },
    proxyPool: {
      total: proxyTotal,
      healthy: proxyHealthy,
      degraded: proxyDegraded,
      dead: proxyDead,
    },
    models: { total: modelTotal },
    upstreamKeys: { total: upstreamTotal },
    requests24h: reqLast24h,
    worker: { healthCheckEnabled: true, intervalMs: 60000 },
  }, { headers: { "Cache-Control": "no-store" } });
}