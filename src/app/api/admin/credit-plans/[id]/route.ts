import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  const plan = await prisma.creditPlan.update({ where: { id }, data: { ...(body.name !== undefined ? { name: String(body.name) } : {}), ...(body.description !== undefined ? { description: String(body.description) } : {}), ...(body.amountIdr !== undefined ? { amountIdr: Number(body.amountIdr) } : {}), ...(body.tokenCredits !== undefined ? { tokenCredits: BigInt(Math.floor(Number(body.tokenCredits))) } : {}), ...(body.accent !== undefined ? { accent: String(body.accent) } : {}), ...(body.active !== undefined ? { active: Boolean(body.active) } : {}), ...(body.sortOrder !== undefined ? { sortOrder: Number(body.sortOrder) } : {}) } });
  return NextResponse.json({ id: plan.id });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.creditPlan.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}