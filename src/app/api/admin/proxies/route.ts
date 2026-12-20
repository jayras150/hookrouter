import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptSecret } from "@/lib/crypto";
import { parseProxyUrl } from "@/lib/gateway/transports/parse-proxy";
import { proxyPool } from "@/lib/gateway/proxy-pool";

const BATCH_LIMIT = 200;

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const proxies = await prisma.proxyNode.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    proxies: proxies.map((p) => ({
      id: p.id,
      protocol: p.protocol,
      safeUrl: p.urlEncrypted.startsWith("v1:")
        ? "[tersembunyi]"
        : p.urlEncrypted,
      status: p.status,
      latencyMs: p.latencyMs,
      lastCheckedAt: p.lastCheckedAt,
      failCount: p.failCount,
      consecutiveFailures: p.consecutiveFailures,
      cooldownUntil: p.cooldownUntil,
      active: p.active,
      successCount: p.successCount,
      lastError: p.lastError,
    })),
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    urls?: string[];
    url?: string;
  } | null;
  const rawUrls = (body?.urls ?? (body?.url ? [body.url] : [])) as string[];
  if (rawUrls.length === 0 || rawUrls.length > BATCH_LIMIT) {
    return NextResponse.json(
      { error: `Masukkan 1–${BATCH_LIMIT} URL proxy.` },
      { status: 400 }
    );
  }

  // Normalisasi: pecah per baris / koma, trim.
  const urls = rawUrls
    .flatMap((u) => u.split(/[\n,]/))
    .map((u) => u.trim())
    .filter(Boolean);

  const created: unknown[] = [];
  const errors: { url: string; error: string }[] = [];

  for (const raw of urls) {
    try {
      const parsed = parseProxyUrl(raw);
      const encrypted = encryptSecret(raw.trim());
      const proxy = await prisma.proxyNode.create({
        data: {
          urlEncrypted: encrypted,
          protocol: parsed.protocol,
          status: "UNKNOWN",
        },
      });
      created.push({ id: proxy.id, safeUrl: parsed.safe });
    } catch (e) {
      errors.push({ url: raw.slice(0, 60), error: (e as Error).message });
    }
  }

  await proxyPool.refresh(true);
  return NextResponse.json(
    { created: created.length, errors },
    { status: errors.length > 0 ? 207 : 201 }
  );
}