import { prisma } from "@/lib/prisma";
import { ModelsTable, type ModelAliasRow } from "@/components/admin/models-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminModelsPage() {
  const models = await prisma.modelAlias.findMany({
    orderBy: { slug: "asc" },
    include: { pricingConfig: true },
  });

  const rows: ModelAliasRow[] = models.map((m) => ({
    id: m.id,
    slug: m.slug,
    name: m.name,
    category: m.category,
    upstreamModel: m.upstreamModel,
    contextWindow: m.contextWindow,
    maxOutputTokens: m.maxOutputTokens,
    rpm: m.rpm,
    priceInput: Number(m.priceInput),
    priceOutput: Number(m.priceOutput),
    active: m.active,
    inputMultiplier: Number(m.pricingConfig?.inputMultiplier ?? 1),
    outputMultiplier: Number(m.pricingConfig?.outputMultiplier ?? 1),
    cachedMultiplier: Number(m.pricingConfig?.cachedMultiplier ?? 0.1),
    pricingConfigured: Boolean(m.pricingConfig?.isActive),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Katalog Model</h1>
        <p className="text-muted-foreground">
          Kelola model yang tersedia dan konfigurasi performanya.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Konfigurasi Model Alias</CardTitle>
        </CardHeader>
        <CardContent>
          <ModelsTable models={rows} />
        </CardContent>
      </Card>
    </div>
  );
}