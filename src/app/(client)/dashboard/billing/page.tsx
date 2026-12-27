"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
import { Download, RefreshCw, Wallet, ShieldCheck, Zap } from "lucide-react";
import { MagicCard } from "@/components/magicui/magic-card";
import { RainbowButton } from "@/components/magicui/rainbow-button";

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
interface CreditPlan { id: string; name: string; description: string; amountIdr: number; tokenCredits: number; accent: string; }

export default function BillingPage() {
  const router = useRouter();
  const [user, setUser] = useState<BillingUser | null>(null);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [topupAmount, setTopupAmount] = useState("100000");
  const [processing, setProcessing] = useState(false);
  const [plans, setPlans] = useState<CreditPlan[]>([]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [meRes, txRes, plansRes] = await Promise.all([
        fetch("/api/v1/billing/me"),
        fetch("/api/v1/billing/transactions?limit=50"),
        fetch("/api/v1/billing/plans"),
      ]);
      if (!meRes.ok || !txRes.ok || !plansRes.ok) throw new Error("Gagal memuat data billing.");
      setUser(((await meRes.json()) as { user: BillingUser }).user);
      setTransactions(((await txRes.json()) as { transactions: TransactionRow[] }).transactions);
      setPlans(((await plansRes.json()) as { plans: CreditPlan[] }).plans);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function topup(amountInput?: number) {
    const amount = Number(amountInput ?? topupAmount);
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
      const rawResponse = await res.text();
      let data: { error?: string; redirectUrl?: string; orderId?: string };
      try {
        data = JSON.parse(rawResponse) as { error?: string; redirectUrl?: string; orderId?: string };
      } catch {
        data = {
          error: `Server mengembalikan respons non-JSON (${res.status}): ${rawResponse.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 240)}`,
        };
      }
      if (!res.ok) {
        toast.error(data.error ?? "Gagal membuat transaksi.");
        return;
      }
      if (data.redirectUrl && data.orderId) {
        window.open(data.redirectUrl, "_blank");
        router.push(`/payment/pending?order_id=${encodeURIComponent(data.orderId)}`);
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
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-card p-6 shadow-2xl backdrop-blur-xl md:p-8">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#00695c]/25 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge className="mb-3 border-[#74e3d3]/20 bg-[#00695c]/20 text-[#74e3d3]"><ShieldCheck className="mr-1 h-3.5 w-3.5" /> Secure wallet</Badge>
          <h1 className="text-3xl font-semibold tracking-tight">Billing &amp; Top-up</h1>
          <p className="mt-2 text-white/60">Kelola saldo, auto-recharge, dan riwayat transaksi.</p>
        </div>
        <Button variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/10" onClick={load}>
          <RefreshCw className="mr-2 h-4 w-4" /> Muat Ulang
        </Button>
        </div>
      </div>

      <section>
        <div className="mb-4"><h2 className="text-xl font-semibold">Paket kredit</h2><p className="text-sm text-muted-foreground">Pilih paket top-up untuk mengisi nominal pembayaran.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <MagicCard key={plan.name} gradientColor={plan.accent}>
              <div className="flex h-full flex-col gap-4 p-5"><div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{plan.name}</p><p className="mt-2 text-2xl font-bold tabular-nums">{formatIDR(plan.amountIdr)}</p><p className="mt-1 text-xs text-muted-foreground">{plan.description}</p><p className="mt-2 text-xs font-semibold text-[#74e3d3]">{plan.tokenCredits.toLocaleString("id-ID")} token credits</p></div><RainbowButton className="mt-auto w-full" disabled={processing} onClick={() => topup(plan.amountIdr)}>{processing ? "Memproses…" : "Pilih paket"}</RainbowButton></div>
            </MagicCard>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-white/10 bg-card shadow-2xl backdrop-blur-xl">
          <CardHeader>
            <CardTitle>Saldo Anda</CardTitle>
            <CardDescription>Saldo dipakai untuk usage pay-as-you-go</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-semibold tabular-nums tracking-tight">{formatIDR(user.balance)}</p>
            <div className="mt-4 flex items-center gap-2 text-xs text-white/50"><Zap className="h-3.5 w-3.5 text-[#f5a623]" /> Pay-as-you-go balance</div>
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

        <Card className="relative overflow-hidden border-white/10 bg-card shadow-2xl backdrop-blur-xl lg:col-span-2">
          <CardHeader>
            <CardTitle>Top-up Kredit</CardTitle>
            <CardDescription>
              Pembayaran aman via Xendit Invoice (QRIS, e-wallet, Virtual Account, dan kanal lainnya).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <Label htmlFor="topup-amount">Nominal (IDR)</Label>
                <div className="mt-1 flex gap-2">
                  {["10000", "20000", "50000", "100000"].map((v) => (
                    <Button
                      key={v}
                      variant={topupAmount === v ? "default" : "outline"}
                      className={topupAmount === v ? "bg-[#d62839] hover:bg-[#b91f30]" : "border-white/15 bg-white/5 text-white hover:bg-white/10"}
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
              <Button className="bg-[#d62839] hover:bg-[#b91f30]" onClick={() => topup()} disabled={processing}>
                <Wallet className="mr-2 h-4 w-4" />
                {processing ? "Memproses…" : "Top-up Sekarang"}
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Minimal Rp10.000. Masukkan nominal custom atau pilih salah satu preset di atas.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-white/10 bg-card shadow-2xl backdrop-blur-xl">
        <CardHeader>
          <CardTitle>Riwayat Transaksi</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <EmptyState title="Belum ada transaksi" description="Lakukan top-up untuk memulai." />
          ) : (
            <div className="grid gap-2">
              {transactions.map((t) => {
                const content = (
                  <>
                    <div>
                      <p className="text-sm font-medium">{t.type === "TOPUP" ? "Top-up" : t.type === "ADJUST" ? "Penyesuaian" : t.type} · <span className="font-mono text-xs">{t.midtransOrderId ?? t.id.slice(0, 8)}</span></p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(t.createdAt)}{t.paymentMethod ? ` · ${t.paymentMethod}` : ""}</p>
                    </div>
                    <div className="flex items-center gap-3"><span className="font-semibold tabular-nums">{formatIDR(t.amount)}</span><Badge variant={t.status === "SUCCESS" ? "success" : t.status === "PENDING" ? "warning" : "destructive"}>{t.status}</Badge>{t.invoiceNumber ? <a href={`/api/v1/billing/invoices/${t.id}`} target="_blank" rel="noreferrer"><Button variant="outline" size="sm"><Download className="h-3.5 w-3.5" /> Invoice</Button></a> : null}</div>
                  </>
                );
                return t.status !== "SUCCESS" && t.midtransOrderId ? (
                <Link
                  key={t.id}
                  href={`/payment/pending?order_id=${encodeURIComponent(t.midtransOrderId)}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3"
                >
                  {content}
                </Link>
                ) : (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3">{content}</div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}