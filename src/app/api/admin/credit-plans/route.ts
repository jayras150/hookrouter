import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const plans = await prisma.creditPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ plans: plans.map((p) => ({ ...p, amountIdr: Number(p.amountIdr), tokenCredits: Number(p.tokenCredits) })) });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body?.name || !body.description || !body.amountIdr || !body.tokenCredits) return NextResponse.json({ error: "Field plan wajib diisi" }, { status: 400 });
  const plan = await prisma.creditPlan.create({ data: { name: String(body.name), description: String(body.description), amountIdr: Number(body.amountIdr), tokenCredits: BigInt(Math.floor(Number(body.tokenCredits))), accent: String(body.accent ?? "#00fff1"), active: body.active !== false, sortOrder: Number(body.sortOrder ?? 0) } });
  return NextResponse.json({ id: plan.id }, { status: 201 });
}