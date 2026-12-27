import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as {
    active?: boolean;
    label?: string;
    upstreamModel?: string | null;
    quotaLimit?: number | null;
    rateLimitPerMinute?: number | null;
    maxUsageUsdPerDay?: number | null;
  } | null;
  if (!body) return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (body.active != null) patch.active = Boolean(body.active);
  if (body.label != null) patch.label = String(body.label);
  if (body.upstreamModel !== undefined) patch.upstreamModel = body.upstreamModel == null ? null : String(body.upstreamModel);
  if (body.quotaLimit != null) patch.quotaLimit = BigInt(Math.floor(body.quotaLimit));
  if (body.rateLimitPerMinute != null) patch.rateLimitPerMinute = Math.max(1, Math.floor(body.rateLimitPerMinute));
  if (body.maxUsageUsdPerDay != null) patch.maxUsageUsdPerDay = Math.max(0, body.maxUsageUsdPerDay);

  const key = await prisma.upstreamKey.update({ where: { id }, data: patch });
  return NextResponse.json({ id: key.id });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.upstreamKey.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}