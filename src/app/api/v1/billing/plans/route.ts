import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const plans = await prisma.creditPlan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, description: true, amountIdr: true, tokenCredits: true, accent: true, sortOrder: true } });
  return NextResponse.json({ plans: plans.map((p) => ({ ...p, amountIdr: Number(p.amountIdr), tokenCredits: Number(p.tokenCredits) })) }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
}