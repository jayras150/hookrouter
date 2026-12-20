import { prisma } from "@/lib/prisma";

/** Snapshot statis konfigurasi ModelAlias untuk cepat di akses tanpa query DB per request. */
export interface ModelConfig {
  id: string;
  slug: string;
  name: string;
  category: "CHAT" | "VISION" | "EMBEDDING";
  upstreamModel: string;
  contextWindow: number;
  maxOutputTokens: number;
  defaultTemperature: number | null;
  rpm: number;
  tpm: number | null;
  priceInput: number;
  priceOutput: number;
  systemGuardEnabled: boolean;
  guardPrompt: string | null;
  identityTemplate: string | null;
  active: boolean;
}

let cache: { models: ModelConfig[]; at: number } | null = null;
const TTL_MS = 30_000;

export async function getModelConfigs(force = false): Promise<ModelConfig[]> {
  if (!force && cache && Date.now() - cache.at < TTL_MS) {
    return cache.models;
  }
  const rows = await prisma.modelAlias.findMany({
    where: { active: true },
    orderBy: { slug: "asc" },
  });
  const models: ModelConfig[] = rows.map((m) => ({
    id: m.id,
    slug: m.slug,
    name: m.name,
    category: m.category,
    upstreamModel: m.upstreamModel,
    contextWindow: m.contextWindow,
    maxOutputTokens: m.maxOutputTokens,
    defaultTemperature: m.defaultTemperature,
    rpm: m.rpm,
    tpm: m.tpm,
    priceInput: Number(m.priceInput),
    priceOutput: Number(m.priceOutput),
    systemGuardEnabled: m.systemGuardEnabled,
    guardPrompt: m.guardPrompt,
    identityTemplate: m.identityTemplate,
    active: m.active,
  }));
  cache = { models, at: Date.now() };
  return models;
}

export async function getModelConfigBySlug(slug: string): Promise<ModelConfig | null> {
  const models = await getModelConfigs();
  return models.find((m) => m.slug === slug && m.active) ?? null;
}

export function invalidateModelCache() {
  cache = null;
}