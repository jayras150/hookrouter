"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Server, HardDrive, Clock3 } from "lucide-react";
import { StatusNav } from "@/components/status-nav";
import { SiteFooter } from "@/components/site-footer";

interface StatusData {
  status: string;
  uptime: string;
  timestamp: string;
  api: { status: string };
  database: { status: string };
  proxyPool: { total: number; healthy: number; degraded: number; dead: number };
  models: { total: number };
  upstreamKeys: { total: number };
  requests24h: number;
}

export default function StatusPage() {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/system/status", { cache: "no-store" });
      const data = (await res.json()) as StatusData;
      setStatus(data);
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
    const interval = setInterval(() => void fetchStatus(), 60_000);
    return () => clearInterval(interval);
  }, []);

  if (loading || !status) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <StatusNav />
        <div className="mx-auto w-full max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
          <p className="mt-4 text-muted-foreground">Loading system status...</p>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StatusNav />
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h1 className="mb-2 text-3xl font-bold tracking-tight">System Status</h1>
          <p className="text-muted-foreground">
            Last updated: {lastUpdated?.toLocaleString()}
          </p>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">API Gateway</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant={status.api.status === "operational" ? "default" : "destructive"}>
                {status.api.status}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Database</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant={status.database.status === "healthy" ? "default" : "secondary"}>
                {status.database.status}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Proxy Pool</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm">
                <span className="font-semibold">
                  {status.proxyPool.healthy}/{status.proxyPool.total}
                </span>{" "}
                healthy
                <br />
                <div className="mt-1 text-xs text-muted-foreground">
                  {status.proxyPool.degraded} degraded
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Models</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{status.models.total}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="mb-1 flex items-center gap-2 text-sm">
                <Server className="h-4 w-4" />
                Upstream Keys
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">
                {status.upstreamKeys.total}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="mb-1 flex items-center gap-2 text-sm">
                <Clock3 className="h-4 w-4" />
                Uptime
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm font-mono">{status.uptime}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="mb-1 flex items-center gap-2 text-sm">
                <HardDrive className="h-4 w-4" />
                Requests (24h)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">
                {status.requests24h.toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}