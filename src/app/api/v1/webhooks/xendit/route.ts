import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyXenditCallback } from "@/lib/xendit";
import { generateInvoicePdf } from "@/lib/invoice";
import fs from "node:fs/promises";
import path from "node:path";

export async function POST(request: Request) {
  if (!verifyXenditCallback(request.headers.get("x-callback-token"))) return NextResponse.json({ error: "Invalid callback token" }, { status: 401 });
  const payload = await request.json().catch(() => null) as { id?: string; external_id?: string; status?: string; paid_amount?: number; amount?: number; payment_method?: string; paid_at?: string } | null;
  if (!payload?.id || !payload.external_id) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  const status = String(payload.status ?? "").toUpperCase();
  const eventId = `${payload.id}:${status}`;
  if (!["PAID", "SETTLED", "SUCCEEDED", "EXPIRED", "FAILED"].includes(status)) return NextResponse.json({ ok: true, status: "pending" });

  const transaction = await prisma.transaction.findUnique({ where: { xenditInvoiceId: payload.external_id }, include: { user: true } });
  if (!transaction || transaction.status !== "PENDING") return NextResponse.json({ ok: true, ignored: "no-pending-transaction" });
  const paidAmount = payload.paid_amount ?? payload.amount;
  if (status === "PAID" || status === "SETTLED" || status === "SUCCEEDED") {
    if (paidAmount !== undefined && Number(paidAmount) !== Number(transaction.amount)) return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    try { await prisma.webhookEvent.create({ data: { source: "xendit", eventId } }); } catch { return NextResponse.json({ ok: true, ignored: "duplicate" }); }
    await prisma.$transaction(async (tx) => {
      await tx.transaction.update({ where: { id: transaction.id }, data: { status: "SUCCESS", paidAt: new Date(), paymentMethod: payload.payment_method ?? "xendit" } });
      await tx.user.update({ where: { id: transaction.userId }, data: { balance: { increment: transaction.amount } } });
      const invoiceNumber = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${transaction.id.slice(0, 6).toUpperCase()}`;
      const pdfBytes = await generateInvoicePdf({ ...transaction, transactionId: transaction.id, status: "PAID", paidAt: new Date(), pdfPath: null, invoiceNumber, transaction: { midtransOrderId: transaction.midtransOrderId, xenditInvoiceId: transaction.xenditInvoiceId, paymentMethod: "xendit", createdAt: transaction.createdAt }, user: transaction.user });
      const pdfPath = path.join(process.cwd(), "storage", "invoices", `${invoiceNumber}.pdf`);
      await fs.mkdir(path.dirname(pdfPath), { recursive: true }); await fs.writeFile(pdfPath, Buffer.from(pdfBytes));
      await tx.invoice.create({ data: { invoiceNumber, userId: transaction.userId, transactionId: transaction.id, amount: transaction.amount, status: "PAID", paidAt: new Date(), pdfPath } });
    });
    return NextResponse.json({ ok: true, status: "paid" });
  }
  await prisma.transaction.update({ where: { id: transaction.id }, data: { status: "FAILED" } });
  return NextResponse.json({ ok: true, status: "failed" });
}