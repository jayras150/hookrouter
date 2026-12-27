import { BarChart3, CreditCard, Boxes, Activity } from "lucide-react";
import Link from "next/link";
import { headers } from "next/headers";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { DashboardBeam } from "@/components/dashboard-beam";
import { DashboardStatistics } from "@/components/client/dashboard-statistics";
import { CopyEndpointButton } from "@/components/client/copy-endpoint-button";
import { MagicCard } from "@/components/magicui/magic-card";
import { BorderBeam } from "@/components/magicui/border-beam";
import { BlurFade } from "@/components/magicui/blur-fade";

export const dynamic = "force-dynamic";

const format = (value: number) => new Intl.NumberFormat("id-ID").format(value);
const formatIdr = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default async function DashboardPage() {
  const user = await requireUser();
  if (!user) redirect("/sign-in");

  const reqHeaders = await headers();
  const host = reqHeaders.get("x-forwarded-host") ?? reqHeaders.get("host") ?? "localhost:3000";
  const proto = reqHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const apiEndpoint = `${proto}://${host}/v1`;

  const since = new Date(Date.now() - 30 * 86400000);
  const [currentUser, logs, activeKeys, activeModels] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.userId }, select: { balance: true } }),
    prisma.requestLog.findMany({ where: { userId: user.userId, createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take: 5000, include: { modelAlias: { select: { slug: true } }, apiKey: { select: { keyPrefix: true } } } }),
    prisma.apiKey.count({ where: { userId: user.userId, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] } }),
    prisma.modelAlias.count({ where: { active: true } }),
  ]);
  const totalRequests = logs.length;
  const totalCost = logs.reduce((sum, log) => sum + Number(log.costIdr), 0);
  const totalTokens = logs.reduce((sum, log) => sum + log.promptTokens + log.completionTokens, 0);
  const successful = logs.filter((log) => log.statusCode >= 200 && log.statusCode < 400).length;
  const withLatency = logs.filter((log) => log.latencyMs !== null);
  const avgLatency = withLatency.length ? Math.round(withLatency.reduce((sum, log) => sum + (log.latencyMs ?? 0), 0) / withLatency.length) : 0;
  const daily = Array.from({ length: 30 }, (_, index) => { const date = new Date(since.getTime() + index * 86400000); const key = date.toISOString().slice(0, 10); const dayLogs = logs.filter((log) => log.createdAt.toISOString().slice(0, 10) === key); return { label: date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" }), requests: dayLogs.length, tokens: dayLogs.reduce((sum, log) => sum + log.promptTokens + log.completionTokens, 0) }; });
  const modelCounts = new Map<string, number>();
  for (const log of logs) if (log.modelAliasId) modelCounts.set(log.modelAliasId, (modelCounts.get(log.modelAliasId) ?? 0) + 1);
  const models = await prisma.modelAlias.findMany({ where: { id: { in: [...modelCounts.keys()] } }, select: { id: true, slug: true } });
  const topModels = models.map((model) => ({ slug: model.slug, count: modelCounts.get(model.id) ?? 0 })).sort((a, b) => b.count - a.count).slice(0, 5);

  const latestLog = logs[0];
  const model = latestLog?.modelAliasId ? await prisma.modelAlias.findUnique({ where: { id: latestLog.modelAliasId } }) : null;
  const modelLogo = model?.slug.toLowerCase().includes("deepseek")
    ? "/providers/deepseek-color.svg"
    : model?.slug.toLowerCase().includes("claude")
      ? "/providers/anthropic.svg"
      : model?.slug.toLowerCase().includes("gemini")
        ? "/providers/deepmind-color.svg"
        : model?.slug.toLowerCase().includes("gpt") || model?.slug.toLowerCase().includes("openai")
          ? "/providers/openai.svg"
          : "/providers/upstage-color.svg";

  const kpis = [
    { label: "Total Requests", value: String(totalRequests), icon: BarChart3 },
    { label: "Total Biaya (IDR)", value: new Intl.NumberFormat("id-ID").format(totalCost), secondaryLabel: "Sisa Saldo (IDR)", secondaryValue: new Intl.NumberFormat("id-ID").format(Number(currentUser?.balance ?? 0)), icon: CreditCard },
    { label: "Reliability", value: `${avgLatency} ms`, secondaryLabel: "Sukses", secondaryValue: `${totalRequests ? ((successful / totalRequests) * 100).toFixed(1) : "0.0"}%`, icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard Klien</h1>
        <p className="text-muted-foreground">
          Ringkasan penggunaan layanan HookRouter Anda.
        </p>
      </div>

      <DashboardBeam agent="Agent tidak tercatat" model={model?.slug ?? "Belum ada model"} modelLogo={modelLogo} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi, idx) => (
          <BlurFade key={kpi.label} delay={idx * 60}>
            <MagicCard className="relative overflow-hidden" gradientColor={idx === 1 ? "#f5a623" : "#7c3aed"}>
              <div className="flex items-center gap-4 p-6">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <kpi.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{kpi.label}</p>
                  <p className="text-xl font-semibold tabular-nums">{kpi.value}</p>
                  {"secondaryLabel" in kpi ? <p className="mt-1 text-xs text-muted-foreground">{kpi.secondaryLabel}: <span className="font-semibold text-foreground">{kpi.secondaryValue}</span></p> : null}
                </div>
              </div>
            </MagicCard>
          </BlurFade>
        ))}
      </div>

      <div className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground"><span className="font-medium text-foreground">{totalTokens.toLocaleString("id-ID")} tokens</span><span className="mx-3">·</span><span className="font-medium text-foreground">{totalRequests} requests</span><span className="mx-3">·</span><span className="font-medium text-foreground">{activeKeys} active keys</span><span className="mx-3">·</span><span className="font-medium text-foreground">{activeModels} active models</span></div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]"><DashboardStatistics days={30} daily={daily} /><Card><CardHeader><CardTitle>Top Models <span className="text-sm font-normal text-muted-foreground">from recent logs</span></CardTitle></CardHeader><CardContent className="space-y-4">{topModels.length ? topModels.map((item) => <div key={item.slug}><div className="mb-1 flex justify-between text-sm"><span className="font-mono">{item.slug}</span><span className="text-muted-foreground">{totalRequests ? ((item.count / totalRequests) * 100).toFixed(1) : "0.0"}%</span></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${totalRequests ? (item.count / totalRequests) * 100 : 0}%` }} /></div></div>) : <p className="text-sm text-muted-foreground">Belum ada data model.</p>}</CardContent></Card></div>

      <Card className="relative overflow-hidden"><BorderBeam size={200} duration={12} /><CardHeader className="flex flex-row items-center justify-between border-b"><div className="flex flex-wrap items-center gap-3"><CardTitle>Endpoint Gateway</CardTitle><code className="rounded-md border bg-muted px-3 py-2 text-xs">{apiEndpoint}</code><CopyEndpointButton endpoint={apiEndpoint} /></div><Link href="/dashboard/docs" className="text-sm text-primary hover:underline">Dokumentasi →</Link></CardHeader><CardContent className="flex items-center justify-between py-3 text-xs text-muted-foreground"><span>Compatible dengan OpenAI dan Anthropic.</span><Link href="/dashboard/docs" className="text-primary hover:underline">Lihat contoh kode →</Link></CardContent></Card>

      <section className="space-y-3"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><h2 className="text-lg font-semibold">Recent Activity</h2><Badge variant="success">● Live</Badge></div><Link href="/dashboard/usage" className="text-sm text-primary hover:underline">Semua log →</Link></div><Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left text-xs"><thead className="border-b bg-muted/30 text-muted-foreground"><tr><th className="px-4 py-3 font-medium">TIME</th><th className="px-4 py-3 font-medium">MODEL</th><th className="px-4 py-3 font-medium">KEY</th><th className="px-4 py-3 font-medium">TOKEN IN/OUT</th><th className="px-4 py-3 font-medium">LATENCY</th><th className="px-4 py-3 font-medium">COST (IDR)</th><th className="px-4 py-3 font-medium">STATUS</th></tr></thead><tbody>{logs.slice(0, 8).map((log) => <tr key={log.id} className="border-b last:border-0"><td className="px-4 py-3 font-mono text-muted-foreground">{log.createdAt.toLocaleDateString("id-ID", { day: "2-digit", month: "short" })}, {log.createdAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</td><td className="px-4 py-3 font-mono font-medium">{log.modelAlias?.slug ?? "—"}</td><td className="px-4 py-3 text-muted-foreground">{log.apiKey?.keyPrefix ?? "—"}…</td><td className="px-4 py-3 font-mono">{format(log.promptTokens)} / {format(log.completionTokens)}</td><td className="px-4 py-3 font-mono">{log.latencyMs ?? "—"} ms</td><td className="px-4 py-3 font-mono">{formatIdr(Number(log.costIdr))}</td><td className="px-4 py-3"><Badge variant={log.statusCode >= 200 && log.statusCode < 400 ? "success" : "destructive"}>{log.statusCode}</Badge></td></tr>)}{logs.length === 0 ? <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Belum ada aktivitas dalam 30 hari terakhir.</td></tr> : null}</tbody></table></div></Card></section>

      <div className="grid gap-4 lg:grid-cols-3">
      </div>
    </div>
  );
}