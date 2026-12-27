import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, status: true, balance: true, rpmLimit: true, tpmLimit: true } });
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
  const [usage, logs] = await Promise.all([
    prisma.requestLog.aggregate({ where: { userId: id }, _count: { _all: true }, _sum: { promptTokens: true, completionTokens: true, costIdr: true } }),
    prisma.requestLog.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, endpoint: true, statusCode: true, promptTokens: true, completionTokens: true, costIdr: true, createdAt: true } }),
  ]);
  return NextResponse.json({ user: { ...user, balance: Number(user.balance) }, usage: { requests: usage._count._all, promptTokens: usage._sum.promptTokens ?? 0, completionTokens: usage._sum.completionTokens ?? 0, costIdr: Number(usage._sum.costIdr ?? 0) }, logs });
}