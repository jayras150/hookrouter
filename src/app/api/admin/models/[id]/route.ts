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
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (body.name) patch.name = String(body.name);
  if (body.description != null) patch.description = String(body.description);
  if (body.category) patch.category = body.category;
  if (body.upstreamModel) patch.upstreamModel = String(body.upstreamModel);
  if (body.contextWindow != null) patch.contextWindow = Number(body.contextWindow);
  if (body.maxOutputTokens != null) patch.maxOutputTokens = Number(body.maxOutputTokens);
  if (body.defaultTemperature != null) patch.defaultTemperature = Number(body.defaultTemperature);
  if (body.rpm != null) patch.rpm = Number(body.rpm);
  if (body.tpm != null) patch.tpm = Number(body.tpm);
  if (body.priceInput != null) patch.priceInput = Number(body.priceInput);
  if (body.priceOutput != null) patch.priceOutput = Number(body.priceOutput);
  if (body.systemGuardEnabled != null) patch.systemGuardEnabled = Boolean(body.systemGuardEnabled);
  if (body.guardPrompt != null) patch.guardPrompt = String(body.guardPrompt);
  if (body.identityTemplate != null) patch.identityTemplate = String(body.identityTemplate);
  if (body.active != null) patch.active = Boolean(body.active);

  const model = await prisma.modelAlias.update({ where: { id }, data: patch as never });
  return NextResponse.json({ model });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  await prisma.modelAlias.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}