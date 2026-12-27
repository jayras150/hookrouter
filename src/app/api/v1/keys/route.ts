import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateClientApiKey } from "@/lib/crypto";
import { isValidIpList } from "@/lib/gateway/api-key-ip";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Data isolation per tenant: hanya key milik user ini.
  const apiKeys = await prisma.apiKey.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    keys: apiKeys.map((k) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      createdAt: k.createdAt,
      expiresAt: k.expiresAt,
      lastUsedAt: k.lastUsedAt,
      budgetLimit: k.budgetLimit == null ? null : Number(k.budgetLimit),
      budgetUsed: Number(k.budgetUsed),
      ipWhitelist: Array.isArray(k.ipWhitelist) ? (k.ipWhitelist as string[]) : [],
      revoked: k.revokedAt != null,
    })),
  });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    expiresAt?: string | null;
    budgetLimit?: number | null;
    ipWhitelist?: string[];
  } | null;
  if (!body?.name?.trim()) {
    return NextResponse.json({ error: "Nama API key wajib diisi." }, { status: 400 });
  }

  if (
    body.ipWhitelist &&
    body.ipWhitelist.length > 0 &&
    !isValidIpList(body.ipWhitelist)
  ) {
    return NextResponse.json({ error: "Format IP whitelist tidak valid." }, { status: 400 });
  }

  const { plain, hash, prefix } = generateClientApiKey();
  let expiresAt: Date | null = null;
  if (body.expiresAt) {
    const d = new Date(body.expiresAt);
    if (Number.isNaN(d.getTime()) || d <= new Date()) {
      return NextResponse.json({ error: "Tanggal kadaluarsa tidak valid." }, { status: 400 });
    }
    expiresAt = d;
  }

  const key = await prisma.apiKey.create({
    data: {
      userId: user.userId,
      name: body.name.trim(),
      keyHash: hash,
      keyPrefix: prefix,
      expiresAt,
      budgetLimit: body.budgetLimit != null ? body.budgetLimit : null,
      ipWhitelist: body.ipWhitelist ?? [],
    },
  });

  // Plain key HANYA dikembalikan sekali ini.
  return NextResponse.json(
    {
      id: key.id,
      name: key.name,
      key: plain,
      keyPrefix: prefix,
      expiresAt: key.expiresAt,
      createdAt: key.createdAt,
    },
    { status: 201 }
  );
}