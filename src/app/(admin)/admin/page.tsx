import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Users, KeyRound, Boxes, Globe, BarChart3 } from "lucide-react";
import { MagicCard } from "@/components/magicui/magic-card";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { BorderBeam } from "@/components/magicui/border-beam";
import { BlurFade } from "@/components/magicui/blur-fade";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const [users, apiKeys, models, proxies, daily, upstreamKeys, proxyStats] =
    await Promise.all([
      prisma.user.count(),
      prisma.apiKey.count(),
      prisma.modelAlias.count(),
      prisma.proxyNode.count(),
      prisma.requestLog.count({
        where: { createdAt: { gte: new Date(Date.now() - 24 * 3600_000) } },
      }),
      prisma.upstreamKey.count(),
      prisma.proxyNode.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

  const stats = [
    { label: "Total User", value: users, icon: Users, href: "/admin/users" },
    { label: "API Key", value: apiKeys, icon: KeyRound, href: "/admin/users" },
    { label: "Model Alias", value: models, icon: Boxes, href: "/admin/models" },
    { label: "Upstream Keys", value: upstreamKeys, icon: KeyRound, href: "/admin/upstream-keys" },
    { label: "Proxies", value: proxies, icon: Globe, href: "/admin/proxies" },
    { label: "Request 24 jam", value: daily, icon: BarChart3, href: "/admin/analytics" },
  ];

  const proxySummary = proxyStats.map((p) => ({
    status: p.status,
    count: p._count._all,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Ringkasan Sistem</h1>
        <p className="text-muted-foreground">
          Pantau kesehatan platform HookRouter.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s, idx) => (
          <BlurFade key={s.label} delay={idx * 50}>
            <Link href={s.href}>
              <MagicCard className="transition-transform duration-200 hover:-translate-y-0.5" gradientColor="#f5a623">
                <div className="flex items-center gap-4 p-6">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                    <p className="text-2xl font-semibold tabular-nums">
                      <NumberTicker value={s.value} />
                    </p>
                  </div>
                </div>
              </MagicCard>
            </Link>
          </BlurFade>
        ))}
      </div>

      <Card className="relative overflow-hidden">
        <BorderBeam size={220} duration={12} />
        <CardHeader>
          <CardTitle>Status Proxy Pool</CardTitle>
          <CardDescription>Ringkasan status kesehatan proxy saat ini</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {proxySummary.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada proxy terdaftar. Tambahkan di menu Proxy Pool.
            </p>
          ) : (
            proxySummary.map((p) => (
              <Badge
                key={p.status}
                variant={
                  p.status === "HEALTHY"
                    ? "success"
                    : p.status === "DEAD"
                      ? "destructive"
                      : "warning"
                }
              >
                {p.status}: {p.count}
              </Badge>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}