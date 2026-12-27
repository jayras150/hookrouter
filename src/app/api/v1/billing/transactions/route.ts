import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const limit = Math.min(200, Math.max(1, Number(searchParams.get("limit") ?? 100)));

  const transactions = await prisma.transaction.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { invoice: { select: { invoiceNumber: true, status: true } } },
  });

  return NextResponse.json({
    transactions: transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      status: t.status,
      // Field lama dipertahankan untuk kompatibilitas dashboard; transaksi baru memakai Xendit.
      midtransOrderId: t.midtransOrderId ?? t.xenditInvoiceId,
      paymentMethod: t.paymentMethod,
      paidAt: t.paidAt,
      createdAt: t.createdAt,
      invoiceNumber: t.invoice?.invoiceNumber ?? null,
      invoiceStatus: t.invoice?.status ?? null,
    })),
  });
}