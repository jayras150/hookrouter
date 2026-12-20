import { BarChart3, CreditCard, KeyRound, FlaskConical, Boxes, BookOpen, Settings } from "lucide-react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // Layout sederhana tanpa dependensi auth agar bisa dibuka sementara;
  // proteksi penuh via middleware (Clerk) + requireUser di production.
  const [totalRequests, totalCost, latestLogs, activeModels] = await Promise.all([
    prisma.requestLog.count(),
    prisma.requestLog.aggregate({ _sum: { costIdr: true } }),
    prisma.requestLog.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.modelAlias.count({ where: { active: true } }),
  ]);

  const kpis = [
    { label: "Total Requests", value: String(totalRequests), icon: BarChart3 },
    { label: "Total Biaya (IDR)", value: new Intl.NumberFormat("id-ID").format(Number(totalCost._sum.costIdr ?? 0)), icon: CreditCard },
    { label: "Model Aktif", value: String(activeModels), icon: Boxes },
  ];

  const quickActions = [
    { href: "/dashboard/api-keys", label: "Kelola API Key", icon: KeyRound },
    { href: "/dashboard/playground", label: "Coba Playground", icon: FlaskConical },
    { href: "/dashboard/usage", label: "Lihat Usage", icon: BarChart3 },
    { href: "/dashboard/billing", label: "Top-up Saldo", icon: CreditCard },
    { href: "/dashboard/docs", label: "Baca Docs", icon: BookOpen },
    { href: "/dashboard/settings", label: "Pengaturan", icon: Settings },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard Klien</h1>
        <p className="text-muted-foreground">
          Ringkasan penggunaan layanan HookRouter Anda.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <kpi.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{kpi.label}</p>
                <p className="text-xl font-semibold">{kpi.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Aktivitas Terbaru</CardTitle>
            <CardDescription>Log request terakhir</CardDescription>
          </CardHeader>
          <CardContent>
            {latestLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada request. Coba lewat Playground atau API key Anda.
              </p>
            ) : (
              <ul className="space-y-2">
                {latestLogs.map((log) => (
                  <li key={log.id} className="flex items-center justify-between text-sm">
                    <span className="font-mono text-xs">
                      {log.endpoint} · {new Date(log.createdAt).toLocaleString("id-ID")}
                    </span>
                    <Badge variant={log.statusCode === 200 ? "success" : "destructive"}>
                      {log.statusCode}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Aksi Cepat</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {quickActions.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent"
              >
                <a.icon className="h-4 w-4 text-muted-foreground" />
                {a.label}
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}