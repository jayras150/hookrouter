import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orderId = new URL(request.url).searchParams.get("order_id");
  if (!orderId) return NextResponse.json({ error: "order_id wajib diisi" }, { status: 400 });

  const transaction = await prisma.transaction.findFirst({
    where: { xenditInvoiceId: orderId, userId: user.userId },
    select: { id: true, amount: true, status: true, xenditInvoiceId: true, paidAt: true },
  });
  if (!transaction) return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });

  return NextResponse.json({
    transaction: { ...transaction, amount: Number(transaction.amount) },
  });
}