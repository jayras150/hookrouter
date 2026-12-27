import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth";
import { ModelCatalogGrid } from "@/components/model-catalog-grid";

export const dynamic = "force-dynamic";

export default async function ModelsCatalogPage() {
  const user = await requireUser();
  const models = await prisma.modelAlias.findMany({
    where: { active: true },
    orderBy: { slug: "asc" },
  });
  const pricingConfigs = await prisma.modelPricingConfig.findMany({
    where: { modelId: { in: models.map((model) => model.id) } },
    select: { modelId: true, inputMultiplier: true, outputMultiplier: true, cachedMultiplier: true, isActive: true },
  });
  const pricingByModel = new Map(pricingConfigs.map((config) => [config.modelId, config]));
  const logs = user ? await prisma.requestLog.findMany({ where: { userId: user.userId, createdAt: { gte: new Date(Date.now() - 14 * 86400000) } }, select: { modelAliasId: true, statusCode: true, createdAt: true } }) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Katalog Model</h1>
        <p className="text-muted-foreground">
          Model yang tersedia melalui gateway HookRouter (masking publik).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary" className="px-3 py-1">
          Chat
        </Badge>
        <Badge variant="info" className="px-3 py-1">
          Vision
        </Badge>
        <Badge variant="warning" className="px-3 py-1">
          Embedding
        </Badge>
      </div>

      <ModelCatalogGrid models={models.map((m) => { const pricing = pricingByModel.get(m.id); return { id: m.id, slug: m.slug, name: m.name, category: m.category, contextWindow: m.contextWindow, rpm: m.rpm, priceInput: Number(m.priceInput), priceOutput: Number(m.priceOutput), inputMultiplier: pricing ? Number(pricing.inputMultiplier) : 1 }; })} logs={logs.map((log) => ({ modelAliasId: log.modelAliasId ?? "", statusCode: log.statusCode, createdAt: log.createdAt.toISOString() }))} />
    </div>
  );
}