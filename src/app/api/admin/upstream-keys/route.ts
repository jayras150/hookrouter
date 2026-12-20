import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptSecret } from "@/lib/crypto";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const keys = await prisma.upstreamKey.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    keys: keys.map((k) => ({
      id: k.id,
      provider: k.provider,
      label: k.label,
      // Tidak menampilkan encryptedKey — hanya status & kuota.
      encPrefix: k.encryptedKey.slice(0, 8) + "…",
      active: k.active,
      quotaLimit: k.quotaLimit == null ? null : String(k.quotaLimit),
      usedQuota: String(k.usedQuota),
      failCount: k.failCount,
      lastFailedAt: k.lastFailedAt,
    })),
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    provider?: string;
    label?: string;
    apiKey?: string;
    quotaLimit?: number | null;
    active?: boolean;
  } | null;
  if (!body?.apiKey || !body?.provider) {
    return NextResponse.json({ error: "apiKey & provider wajib diisi." }, { status: 400 });
  }
  if (!["SOLAR_MINI_4", "SOLAR_PRO_4"].includes(body.provider)) {
    return NextResponse.json({ error: "Provider tidak valid." }, { status: 400 });
  }

  const encrypted = encryptSecret(body.apiKey);
  const key = await prisma.upstreamKey.create({
    data: {
      provider: body.provider as "SOLAR_MINI_4" | "SOLAR_PRO_4",
      label: body.label ?? null,
      encryptedKey: encrypted,
      active: body.active ?? true,
      quotaLimit: body.quotaLimit != null ? BigInt(Math.floor(body.quotaLimit)) : null,
    },
  });

  return NextResponse.json({ id: key.id }, { status: 201 });
}