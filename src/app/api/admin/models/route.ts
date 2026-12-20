import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MODEL_FIELDS = {
  id: true,
  slug: true,
  name: true,
  description: true,
  category: true,
  upstreamModel: true,
  contextWindow: true,
  maxOutputTokens: true,
  defaultTemperature: true,
  rpm: true,
  tpm: true,
  priceInput: true,
  priceOutput: true,
  systemGuardEnabled: true,
  guardPrompt: true,
  identityTemplate: true,
  active: true,
} as const;

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const models = await prisma.modelAlias.findMany({
    orderBy: { slug: "asc" },
    select: MODEL_FIELDS,
  });

  return NextResponse.json({
    models: models.map((m) => ({
      ...m,
      priceInput: Number(m.priceInput),
      priceOutput: Number(m.priceOutput),
      defaultTemperature: m.defaultTemperature ?? null,
    })),
  });
}

async function validateModelBody(body: Record<string, unknown>) {
  const required = ["slug", "name", "category", "upstreamModel", "contextWindow", "maxOutputTokens", "rpm", "priceInput", "priceOutput"];
  for (const key of required) {
    if (body[key] == null) {
      return `Field '${key}' wajib diisi.`;
    }
  }
  if (!["CHAT", "VISION", "EMBEDDING"].includes(String(body.category))) {
    return "Kategori tidak valid.";
  }
  return null;
}

function toModelData(body: Record<string, unknown>) {
  return {
    slug: String(body.slug).toLowerCase().replace(/\s+/g, "-"),
    name: String(body.name),
    description: body.description ? String(body.description) : null,
    category: body.category as "CHAT" | "VISION" | "EMBEDDING",
    upstreamModel: String(body.upstreamModel),
    contextWindow: Number(body.contextWindow),
    maxOutputTokens: Number(body.maxOutputTokens),
    defaultTemperature:
      body.defaultTemperature != null ? Number(body.defaultTemperature) : null,
    rpm: Number(body.rpm),
    tpm: body.tpm != null ? Number(body.tpm) : null,
    priceInput: Number(body.priceInput),
    priceOutput: Number(body.priceOutput),
    systemGuardEnabled: Boolean(body.systemGuardEnabled),
    guardPrompt: body.guardPrompt ? String(body.guardPrompt) : null,
    identityTemplate: body.identityTemplate ? String(body.identityTemplate) : null,
    active: body.active != null ? Boolean(body.active) : true,
  };
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });

  const err = await validateModelBody(body);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const existing = await prisma.modelAlias.findUnique({ where: { slug: String(body.slug).toLowerCase().replace(/\s+/g, "-") } });
  if (existing) return NextResponse.json({ error: "Slug model sudah dipakai." }, { status: 409 });

  const model = await prisma.modelAlias.create({ data: toModelData(body) });
  return NextResponse.json({ model }, { status: 201 });
}