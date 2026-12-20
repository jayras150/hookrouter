import { prisma } from "@/lib/prisma";
import { ProxiesTable, type ProxyRow } from "@/components/admin/proxies-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminProxiesPage() {
  const proxies = await prisma.proxyNode.findMany({
    orderBy: { createdAt: "desc" },
  });

  const rows: ProxyRow[] = proxies.map((p) => ({
    id: p.id,
    protocol: p.protocol,
    safeUrl: p.urlEncrypted.startsWith("v1:") ? "•".repeat(24) + " (enkripsi)" : p.urlEncrypted,
    status: p.status,
    latencyMs: p.latencyMs,
    lastCheckedAt: p.lastCheckedAt ? p.lastCheckedAt.toISOString() : null,
    failCount: p.failCount,
    consecutiveFailures: p.consecutiveFailures,
    cooldownUntil: p.cooldownUntil ? p.cooldownUntil.toISOString() : null,
    active: p.active,
    successCount: p.successCount,
    lastError: p.lastError,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Proxy Pool Manager</h1>
        <p className="text-muted-foreground">
          Pool wajib untuk semua outbound ke upstream. Fail-closed — tanpa
          proxy sehat, request ditolak.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Proxy Nodes</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada proxy. Import minimal 1 proxy agar gateway dapat
              meneruskan request.
            </p>
          ) : (
            <ProxiesTable proxies={rows} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}