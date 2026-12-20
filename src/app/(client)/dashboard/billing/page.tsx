"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { formatIDR, formatDateTime } from "@/lib/utils";
import { ErrorState, LoadingState, EmptyState } from "@/components/ui/states";
import { Download, RefreshCw, Wallet } from "lucide-react";

interface BillingUser {
  id: string;
  email: string;
  name: string;
  balance: number;
  autoRecharge: boolean;
}

interface TransactionRow {
  id: string;
  type: string;
  amount: number;
  status: string;
  midtransOrderId: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
  invoiceNumber: string | null;
  invoiceStatus: string | null;
}

export default function BillingPage() {
  const [user, setUser] = useState<BillingUser | null>(null);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [topupAmount, setTopupAmount] = useState("100000");
  const [processing, setProcessing] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [meRes, txRes] = await Promise.all([
        fetch("/api/v1/billing/me"),
        fetch("/api/v1/billing/transactions?limit=50"),
      ]);
      if (!meRes.ok || !txRes.ok) throw new Error("Gagal memuat data billing.");
      setUser(((await meRes.json()) as { user: BillingUser }).user);
      setTransactions(((await txRes.json()) as { transactions: TransactionRow[] }).transactions);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function topup() {
    const amount = Number(topupAmount);
    if (!amount || amount < 10000) {
      toast.error("Minimal top-up Rp10.000.");
      return;
    }
    setProcessing(true);
    try {
      const res = await fetch("/api/v1/billing/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Gagal membuat transaksi.");
        return;
      }
      // Arahkan ke Midtrans Snap (sandbox/prod).
      if (data.redirectUrl) {
        window.open(data.redirectUrl, "_blank");
      } else if (data.snapToken) {
        toast.info("Snap token dibuat. Integrasi popup snap.js dapat ditambahkan.");
        window.open(
          `https://app.sandbox.midtrans.com/snap/v2/vtweb/${data.snapToken}`,
          "_blank"
        );
      }
      toast.success("Transaksi dibuat. Saldo akan bertambah setelah pembayaran diverifikasi.");
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setProcessing(false);
    }
  }

  if (loading) return <LoadingState rows={5} />;
  if (error) return <ErrorState description={error} onRetry={load} />;
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Billing &amp; Top-up</h1>
          <p className="text-muted-foreground">Kelola saldo dan riwayat transaksi.</p>
        </div>
        <Button variant="outline" onClick={load}>
          <RefreshCw className="mr-2 h-4 w-4" /> Muat Ulang
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Saldo Anda</CardTitle>
            <CardDescription>Saldo dipakai untuk usage pay-as-you-go</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">{formatIDR(user.balance)}</p>
            <div className="mt-4 flex items-center justify-between">
              <Label htmlFor="auto-recharge" className="text-sm">
                Auto-recharge
              </Label>
              <Switch
                id="auto-recharge"
                checked={user.autoRecharge}
                onCheckedChange={async (v) => {
                  await fetch("/api/v1/alerts", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ autoRecharge: v }),
                  });
                  setUser({ ...user, autoRecharge: v });
                  toast.success(v ? "Auto-recharge aktif." : "Auto-recharge nonaktif.");
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Top-up Kredit</CardTitle>
            <CardDescription>
              Pembayaran via Midtrans Snap (Virtual Account, QRIS, e-wallet, dsb.)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <Label htmlFor="topup-amount">Nominal (IDR)</Label>
                <div className="mt-1 flex gap-2">
                  {["100000", "250000", "500000", "1000000"].map((v) => (
                    <Button
                      key={v}
                      variant={topupAmount === v ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTopupAmount(v)}
                    >
                      {formatIDR(v)}
                    </Button>
                  ))}
                </div>
                <Input
                  id="topup-amount"
                  type="number"
                  className="mt-2 w-56"
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(e.target.value)}
                  min={10000}
                />
              </div>
              <Button onClick={topup} disabled={processing}>
                <Wallet className="mr-2 h-4 w-4" />
                {processing ? "Memproses…" : "Top-up Sekarang"}
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Minimal Rp10.000. Pembayaran akan diverifikasi otomatis via webhook
              Midtrans.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Transaksi</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <EmptyState title="Belum ada transaksi" description="Lakukan top-up untuk memulai." />
          ) : (
            <div className="grid gap-2">
              {transactions.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {t.type === "TOPUP" ? "Top-up" : t.type === "ADJUST" ? "Penyesuaian" : t.type}
                      {" · "}
                      <span className="font-mono text-xs">
                        {t.midtransOrderId ?? t.id.slice(0, 8)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(t.createdAt)}
                      {t.paymentMethod ? ` · ${t.paymentMethod}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold tabular-nums">{formatIDR(t.amount)}</span>
                    <Badge
                      variant={
                        t.status === "SUCCESS"
                          ? "success"
                          : t.status === "PENDING"
                            ? "warning"
                            : "destructive"
                      }
                    >
                      {t.status}
                    </Badge>
                    {t.invoiceNumber ? (
                                          <a href={`/api/v1/billing/invoices/${t.id}`} target="_blank" rel="noreferrer">
                                            <Button variant="outline" size="sm">
                          <Download className="h-3.5 w-3.5" />
                          Invoice
                                            </Button>
                                          </a>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}