import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const since90 = new Date(Date.now() - 90 * 86400_000);
  const [dailyRaw, totalAgg, byModelRaw] = await Promise.all([
    prisma.requestLog.groupBy({
      by: ["createdAt", "statusCode"],
      _count: { _all: true },
      _sum: { promptTokens: true, completionTokens: true, costIdr: true },
      where: { createdAt: { gte: since90 } },
    }),
    prisma.requestLog.aggregate({
      _count: { _all: true },
      _sum: { costIdr: true, promptTokens: true, completionTokens: true },
      where: { createdAt: { gte: since90 } },
    }),
    prisma.requestLog.groupBy({
      by: ["modelAliasId"],
      _count: { _all: true },
      _sum: { costIdr: true, promptTokens: true, completionTokens: true },
      where: { createdAt: { gte: since90 }, modelAliasId: { not: null } },
      orderBy: { _count: { modelAliasId: "desc" } },
      take: 10,
    }),
  ]);

  const byDay = new Map<string, { requests: number; errors: number; cost: number }>();
  for (const row of dailyRaw) {
    const date = row.createdAt.toISOString().slice(0, 10);
    const cur = byDay.get(date) ?? { requests: 0, errors: 0, cost: 0 };
    cur.requests += row._count._all;
    if (row.statusCode >= 400) cur.errors += row._count._all;
    cur.cost += Number(row._sum.costIdr ?? 0);
    byDay.set(date, cur);
  }
  const daily = [...byDay.entries()]
    .map(([date, v]) => ({ date, ...v }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const modelIds = byModelRaw
    .map((r) => r.modelAliasId)
    .filter((x): x is string => Boolean(x));
  const models = await prisma.modelAlias.findMany({
    where: { id: { in: modelIds } },
    select: { id: true, slug: true },
  });
  const modelMap = new Map(models.map((m) => [m.id, m.slug]));
  const byModel = byModelRaw.map((r) => ({
    slug: r.modelAliasId ? modelMap.get(r.modelAliasId) ?? "—" : "—",
    requests: r._count._all,
    costIdr: Number(r._sum.costIdr ?? 0),
    tokens: (r._sum.promptTokens ?? 0) + (r._sum.completionTokens ?? 0),
  }));

  const maxDaily = Math.max(1, ...daily.map((d) => d.requests));
  const maxModel = Math.max(1, ...byModel.map((m) => m.requests));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-muted-foreground">
          Trafik sistem 90 hari terakhir (semua user).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Request</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {totalAgg._count._all.toLocaleString("id-ID")}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total Biaya (IDR)</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {Number(totalAgg._sum.costIdr ?? 0).toLocaleString("id-ID")}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Token</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {((totalAgg._sum.promptTokens ?? 0) + (totalAgg._sum.completionTokens ?? 0)).toLocaleString("id-ID")}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Request per Hari</CardTitle>
          <CardDescription>Bar hijau = sukses, merah = error</CardDescription>
        </CardHeader>
        <CardContent>
          {daily.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada data.</p>
          ) : (
            <div className="flex h-48 items-end gap-1 overflow-x-auto">
              {daily.map((d) => (
                <div key={d.date} className="flex h-full flex-1 flex-col justify-end">
                  <div
                    className="w-full rounded-t bg-primary/80"
                    style={{ height: `${(d.requests / maxDaily) * 100}%` }}
                    title={`${d.date}: ${d.requests} request`}
                  />
                  {d.errors > 0 ? (
                    <div
                      className="w-full rounded-b bg-destructive/80"
                      style={{ height: `${(d.errors / maxDaily) * 100}%` }}
                      title={`${d.date}: ${d.errors} error`}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Teratas per Model</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {byModel.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada data.</p>
          ) : (
            byModel.map((m) => (
              <div key={m.slug} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-mono text-xs">{m.slug}</span>
                  <span className="text-muted-foreground">
                    {m.requests} req · {Number(m.costIdr).toLocaleString("id-ID")} IDR
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(m.requests / maxModel) * 100}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}