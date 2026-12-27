import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateClientApiKey } from "@/lib/crypto";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.apiKey.findFirst({ where: { id, userId: user.userId } });
  if (!current) return NextResponse.json({ error: "API key tidak ditemukan." }, { status: 404 });
  if (current.revokedAt) return NextResponse.json({ error: "API key sudah direvoke." }, { status: 400 });

  const generated = generateClientApiKey();
  const next = await prisma.$transaction(async (tx) => {
    await tx.apiKey.update({ where: { id: current.id }, data: { revokedAt: new Date() } });
    return tx.apiKey.create({
      data: {
        userId: current.userId,
        name: current.name,
        keyHash: generated.hash,
        keyPrefix: generated.prefix,
        expiresAt: current.expiresAt,
        budgetLimit: current.budgetLimit,
        ipWhitelist: Array.isArray(current.ipWhitelist) ? (current.ipWhitelist as string[]) : [],
      },
    });
  });

  return NextResponse.json({ id: next.id, name: next.name, key: generated.plain, keyPrefix: generated.prefix }, { status: 201 });
}