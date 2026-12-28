"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download, RefreshCw } from "lucide-react";
import { Radio } from "lucide-react";
import { formatDateTime, formatIDR, formatCompact } from "@/lib/utils";
import { ErrorState, EmptyState, LoadingState } from "@/components/ui/states";
import { Switch } from "@/components/ui/switch";

interface LogRow {
  id: string;
  createdAt: string;
  endpoint: string;
  model: string;
  apiKeyName: string;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number | null;
  statusCode: number;
  costIdr: number;
}

interface UsageData {
  daily: { date: string; requests: number; tokens: number; costIdr: number }[];
  total: {
    requests: number;
    promptTokens: number;
    completionTokens: number;
    costIdr: number;
  };
  recent: { id: string; model: string; statusCode: number; costIdr: number; createdAt: string }[];
}

export default function UsagePage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [model, setModel] = useState("all");
  const [data, setData] = useState<UsageData | null>(null);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      if (model !== "all") qs.set("model", model);

      const [usageRes, logsRes] = await Promise.all([
        fetch(`/api/v1/usage?${qs}`),
        fetch(`/api/v1/logs?${qs}&limit=100`),
      ]);
      if (!usageRes.ok || !logsRes.ok) throw new Error("Gagal memuat data usage.");
      const usage = (await usageRes.json()) as UsageData;
      const logData = ((await logsRes.json()) as { logs: LogRow[] }).logs;
      setData(usage);
      setLogs(logData);
      setModels(Array.from(new Set(logData.map((l) => l.model))));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [from, to, model]);

  useEffect(() => {
    // sengaja hanya dijalankan pada mount — filter diterapkan lewat tombol Terapkan
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void load();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, load]);

  function exportCsv() {
    const qs = new URLSearchParams();
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    if (model !== "all") qs.set("model", model);
    window.open(`/api/v1/export?${qs}`, "_blank");
  }

  if (loading) return <LoadingState rows={6} />;
  if (error) return <ErrorState description={error} onRetry={load} />;
  if (!data) return null;

  const maxDaily = Math.max(1, ...data.daily.map((d) => d.tokens));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Usage &amp; Logs</h1>
          <p className="text-muted-foreground">
            Pantau konsumsi token, biaya, dan log request Anda.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
            <Radio className={autoRefresh ? "h-4 w-4 animate-pulse text-emerald-500" : "h-4 w-4 text-muted-foreground"} />
            <span>{autoRefresh ? "Auto-refresh aktif" : "Auto-refresh"}</span>
            <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} aria-label="Aktifkan auto-refresh" />
          </div>
          <Button variant="outline" onClick={exportCsv}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Dari</p>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-44" />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Sampai</p>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-44" />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Model</p>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Semua model" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua model</SelectItem>
                              {models.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={load} variant="secondary">
            <RefreshCw className="mr-2 h-4 w-4" /> Terapkan
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Request</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold tabular-nums">
            {data.total.requests.toLocaleString("id-ID")}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Token Input</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold tabular-nums">
            {formatCompact(data.total.promptTokens)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Token Output</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold tabular-nums">
            {formatCompact(data.total.completionTokens)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Biaya (IDR)</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold tabular-nums">
            {formatIDR(data.total.costIdr)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tren Token Harian</CardTitle>
          <CardDescription>Total token per hari (7 hari terakhir)</CardDescription>
        </CardHeader>
        <CardContent>
          {data.daily.length === 0 ? (
            <EmptyState title="Belum ada penggunaan" description="Data akan muncul setelah Anda melakukan request." />
          ) : (
            <div className="flex h-44 items-end gap-1 overflow-x-auto">
              {data.daily.map((d) => (
                <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end">
                  <div
                    className="w-full rounded-t bg-primary/80"
                    style={{ height: `${(d.tokens / maxDaily) * 100}%` }}
                    title={`${d.date}: ${d.tokens} token`}
                  />
                  <span className="mt-1 w-full truncate text-center text-[10px] text-muted-foreground">
                    {d.date.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Request Logs</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <EmptyState title="Belum ada log" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Token In/Out</TableHead>
                  <TableHead>Latency</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Biaya</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(l.createdAt)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{l.model}</TableCell>
                    <TableCell className="tabular-nums text-xs">
                      {l.promptTokens}/{l.completionTokens}
                    </TableCell>
                    <TableCell className="tabular-nums text-xs">
                      {l.latencyMs == null ? "—" : `${l.latencyMs}ms`}
                    </TableCell>
                    <TableCell>
                      <Badge variant={l.statusCode === 200 ? "success" : l.statusCode === 429 ? "warning" : "destructive"}>
                        {l.statusCode}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums text-xs">
                      {formatIDR(l.costIdr)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}