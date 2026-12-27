import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";

export default function PaymentSuccessPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-emerald-400/30 bg-card p-8 text-center shadow-2xl backdrop-blur-xl">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-400" />
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
        <h1 className="mt-5 text-2xl font-semibold">Pembayaran berhasil</h1>
        <p className="mt-2 text-sm text-muted-foreground">Saldo Anda akan diperbarui setelah pembayaran berhasil divalidasi.</p>
        <Link href="/dashboard/billing" className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90">Kembali ke Billing <ArrowRight className="ml-2 h-4 w-4" /></Link>
      </div>
    </main>
  );
}