"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Clock3, CheckCircle2, XCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";

export default function PaymentPendingPage() {
  const params = useSearchParams();
  const orderId = params.get("order_id");
  const [status, setStatus] = useState("PENDING");

  useEffect(() => {
    if (!orderId) return;
    const poll = async () => {
      const res = await fetch(`/api/v1/billing/status?order_id=${encodeURIComponent(orderId)}`);
      if (res.ok) setStatus(((await res.json()).transaction.status as string) ?? "PENDING");
    };
    void poll();
    const timer = window.setInterval(poll, 5000);
    return () => window.clearInterval(timer);
  }, [orderId]);

  const paid = status === "SUCCESS";
  const failed = status === "FAILED" || status === "CANCELLED";
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 text-center shadow-2xl backdrop-blur-xl">
        {paid ? <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" /> : failed ? <XCircle className="mx-auto h-16 w-16 text-rose-500" /> : <Clock3 className="mx-auto h-16 w-16 animate-pulse text-amber-500" />}
        <h1 className="mt-5 text-2xl font-semibold">{paid ? "Pembayaran berhasil" : failed ? "Pembayaran gagal" : "Menunggu konfirmasi pembayaran"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Status transaksi: {status}. Halaman ini diperbarui otomatis.</p>
        <Link href="/dashboard/billing" className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium shadow-sm hover:bg-accent">Kembali ke Billing</Link>
      </div>
    </main>
  );
}