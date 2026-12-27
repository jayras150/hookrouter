import Link from "next/link";
import { XCircle, ArrowLeft } from "lucide-react";

export default function PaymentFailedPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-400/30 bg-card p-8 text-center shadow-2xl backdrop-blur-xl">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-orange-400 to-rose-500" />
        <XCircle className="mx-auto h-16 w-16 text-rose-500" />
        <h1 className="mt-5 text-2xl font-semibold">Pembayaran gagal</h1>
        <p className="mt-2 text-sm text-muted-foreground">Pembayaran dibatalkan, ditolak, atau kedaluwarsa. Tidak ada saldo yang dikreditkan.</p>
        <Link href="/dashboard/billing" className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium shadow-sm hover:bg-accent"><ArrowLeft className="mr-2 h-4 w-4" /> Kembali ke Billing</Link>
      </div>
    </main>
  );
}