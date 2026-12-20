import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { probeAllProxies } from "@/lib/gateway/proxy-health";

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const results = await probeAllProxies();
  return NextResponse.json({
    results,
    healthy: results.filter((r) => r.status === "HEALTHY").length,
    degraded: results.filter((r) => r.status === "DEGRADED").length,
    dead: results.filter((r) => r.status === "DEAD").length,
  });
}