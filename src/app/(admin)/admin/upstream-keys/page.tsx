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
    upstreamModel: k.upstreamModel,
    active: k.active,
    quotaLimit: k.quotaLimit == null ? null : String(k.quotaLimit),
    usedQuota: String(k.usedQuota),
    rateLimitPerMinute: k.rateLimitPerMinute,
    maxUsageUsdPerDay: k.maxUsageUsdPerDay == null ? null : Number(k.maxUsageUsdPerDay),
    usageUsdToday: Number(k.usageUsdToday),
    failCount: k.failCount,
    lastFailedAt: k.lastFailedAt ? k.lastFailedAt.toISOString() : null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Upstream API Key Pool</h1>
        <p className="text-muted-foreground">
          Multi-key dengan failover otomatis untuk menjaga ketersediaan layanan.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Upstream Keys</CardTitle>
        </CardHeader>
        <CardContent>
          <UpstreamKeysTable keys={rows} />
        </CardContent>
      </Card>
    </div>
  );
}