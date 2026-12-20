import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyMidtransSignature } from "@/lib/midtrans";
import { generateInvoicePdf } from "@/lib/invoice";
import fs from "node:fs/promises";
import path from "node:path";

const VALID_STATUSES = new Set(["capture", "settlement", "deny", "cancel", "expire", "pending"]);
const PAID_STATUSES = new Set(["capture", "settlement"]);

/**
 * Webhook Midtrans (Snap) — idempotent:
 * - Verifikasi signature HMAC SHA-512.
 * - Ledger WebhookEvent UNIQUE(midtrans, eventId) mencegah retry mendobel saldo.
 * - Hanya transisi status valid yang diproses.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const orderId = String(payload.order_id ?? "");
  const statusCode = String(payload.status_code ?? "");
  const grossAmount = String(payload.gross_amount ?? "");
  const signatureKey = String(payload.signature_key ?? "");
  const eventId = `${orderId}:${statusCode}`;

  if (!verifyMidtransSignature(orderId, statusCode, grossAmount, signatureKey)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (!VALID_STATUSES.has(String(payload.transaction_status ?? ""))) {
    return NextResponse.json({ ok: true, ignored: "unknown-status" });
  }

  // Idempotency guard (ledger).
  const existing = await prisma.webhookEvent.findUnique({
    where: { source_eventId: { source: "midtrans", eventId } },
  });
  if (existing) {
    return NextResponse.json({ ok: true, ignored: "duplicate" });
  }
  await prisma.webhookEvent.create({
    data: { source: "midtrans", eventId },
  });

  const transaction = await prisma.transaction.findUnique({
    where: { midtransOrderId: orderId },
    include: { user: true },
  });
  if (!transaction || transaction.status !== "PENDING") {
    return NextResponse.json({ ok: true, ignored: "no-pending-transaction" });
  }

  const transactionStatus = String(payload.transaction_status ?? "");
  const fraud = String(payload.fraud_status ?? "");

  // Tandai sukses hanya untuk capture/settlement tanpa fraud concern.
  const isPaid = PAID_STATUSES.has(transactionStatus) && fraud !== "challenge";
  const isFailed = ["deny", "cancel", "expire"].includes(transactionStatus);

  if (isPaid) {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.transaction.update({
        where: { id: transaction.id },
        data: {
          status: "SUCCESS",
          paidAt: new Date(),
          paymentMethod: String(payload.payment_type ?? null),
        },
      });

      // Kredit saldo (atomic).
      const user = await tx.user.update({
        where: { id: transaction.userId },
        data: { balance: { increment: transaction.amount } },
      });

      // Buat invoice + PDF.
      const invoiceNumber = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${transaction.id.slice(0, 6).toUpperCase()}`;
      const pdfBytes = await generateInvoicePdf({
              id: transaction.id,
              invoiceNumber,
              userId: transaction.userId,
              transactionId: transaction.id,
              amount: transaction.amount,
              status: "PAID",
              paidAt: new Date(),
              pdfPath: null,
              createdAt: transaction.createdAt,
              updatedAt: transaction.updatedAt ?? transaction.createdAt,
        transaction: {
          midtransOrderId: transaction.midtransOrderId ?? null,
          paymentMethod: null,
          createdAt: transaction.createdAt,
        },
        user: transaction.user,
      });

      const pdfDir = path.join(process.cwd(), "storage", "invoices");
      await fs.mkdir(pdfDir, { recursive: true });
      const pdfPath = path.join(pdfDir, `${invoiceNumber}.pdf`);
      await fs.writeFile(pdfPath, Buffer.from(pdfBytes));

      await tx.invoice.create({
        data: {
          invoiceNumber,
          userId: transaction.userId,
          transactionId: transaction.id,
          amount: transaction.amount,
          status: "PAID",
          paidAt: new Date(),
          pdfPath,
        },
      });

      return { updated, user };
    });
    return NextResponse.json({ ok: true, status: "paid" });
  }

  if (isFailed) {
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: "FAILED" },
    });
    return NextResponse.json({ ok: true, status: "failed" });
  }

  return NextResponse.json({ ok: true, status: "pending" });
}