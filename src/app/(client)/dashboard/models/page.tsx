import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatIDR, formatCompact } from "@/lib/utils";

export const dynamic = "force-dynamic";

const CATEGORY_VARIANT: Record<string, "default" | "info" | "warning"> = {
  CHAT: "default",
  VISION: "info",
  EMBEDDING: "warning",
};

export default async function ModelsCatalogPage() {
  const models = await prisma.modelAlias.findMany({
    where: { active: true },
    orderBy: { slug: "asc" },
  });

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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {models.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada model aktif.
          </p>
        ) : (
          models.map((m) => (
            <Card key={m.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="font-mono text-base">{m.slug}</CardTitle>
                    <CardDescription>{m.name}</CardDescription>
                  </div>
                  <Badge variant={CATEGORY_VARIANT[m.category]}>{m.category}</Badge>
                </div>
              </CardHeader>
              <CardContent className="grid flex-1 grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Context Window</p>
                  <p className="font-medium tabular-nums">
                    {formatCompact(m.contextWindow)} token
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Max Output</p>
                  <p className="font-medium tabular-nums">{m.maxOutputTokens}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Harga Input / 1M</p>
                                  <p className="font-medium">{formatIDR(Number(m.priceInput))}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Harga Output / 1M</p>
                                  <p className="font-medium">{formatIDR(Number(m.priceOutput))}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Rate Limit</p>
                  <p className="font-medium">
                    {m.rpm} RPM{m.tpm ? ` · ${formatCompact(m.tpm)} TPM` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge variant="success">Tersedia</Badge>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}