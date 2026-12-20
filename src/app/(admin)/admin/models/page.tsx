import { prisma } from "@/lib/prisma";
import { ModelsTable, type ModelAliasRow } from "@/components/admin/models-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminModelsPage() {
  const models = await prisma.modelAlias.findMany({
    orderBy: { slug: "asc" },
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
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Model Masking</h1>
        <p className="text-muted-foreground">
          Mapping model publik → upstream solar-mini-4 / solar-pro-4.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Konfigurasi Model Alias</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada model. Tambahkan model alias pertama Anda.
            </p>
          ) : (
            <ModelsTable models={rows} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}