import { prisma } from "@/lib/prisma";
import {
  UpstreamKeysTable,
  type UpstreamKeyRow,
} from "@/components/admin/upstream-keys-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminUpstreamKeysPage() {
  const keys = await prisma.upstreamKey.findMany({
    orderBy: { createdAt: "desc" },
  });

  const rows: UpstreamKeyRow[] = keys.map((k) => ({
    id: k.id,
    provider: k.provider,
    label: k.label,
    active: k.active,
    quotaLimit: k.quotaLimit == null ? null : String(k.quotaLimit),
    usedQuota: String(k.usedQuota),
    failCount: k.failCount,
    lastFailedAt: k.lastFailedAt ? k.lastFailedAt.toISOString() : null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Upstream API Key Pool</h1>
        <p className="text-muted-foreground">
          Multi-key untuk solar-mini-4 / solar-pro-4 dengan failover otomatis.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Upstream Keys</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada upstream key. Tambahkan untuk mengaktifkan gateway.
            </p>
          ) : (
            <UpstreamKeysTable keys={rows} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}