import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { proxyPool } from "@/lib/gateway/proxy-pool";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { active?: boolean } | null;
  if (!body || body.active == null) {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  await prisma.proxyNode.update({
    where: { id },
    data: {
      active: Boolean(body.active),
      ...(body.active ? { cooldownUntil: null, consecutiveFailures: 0 } : {}),
    },
  });
  await proxyPool.refresh(true);
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.proxyNode.delete({ where: { id } });
  await proxyPool.refresh(true);
  return NextResponse.json({ ok: true });
}