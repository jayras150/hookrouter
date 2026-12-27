import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createXenditInvoice, generateXenditInvoiceId } from "@/lib/xendit";

/** Top-up saldo via Xendit Invoice. */
export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { amount?: number } | null;
  const amount = Math.floor(Number(body?.amount ?? 0));
  if (!Number.isFinite(amount) || amount < 10000) {
    return NextResponse.json(
      { error: "Nominal top-up minimal Rp10.000." },
      { status: 400 }
    );
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } });
  if (!dbUser) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });

  const orderId = generateXenditInvoiceId();
  const appUrl = process.env.APP_URL ?? "";
  if (!appUrl || !/^https:\/\//i.test(appUrl) || /localhost|127\.0\.0\.1/i.test(appUrl)) return NextResponse.json({ error: "APP_URL harus berupa URL HTTPS publik untuk Xendit." }, { status: 500 });

  // Simpan transaksi PENDING dulu (idempotency key = orderId unik).
  const transaction = await prisma.transaction.create({
    data: {
      userId: user.userId,
      type: "TOPUP",
      amount,
      status: "PENDING",
      xenditInvoiceId: orderId,
      idempotencyKey: `topup:${orderId}`,
    },
  });

  try {
    const payment = await createXenditInvoice({ externalId: orderId, amount, payerEmail: dbUser.email, description: `Top-up HookRouter ${orderId}`, successRedirectUrl: `${appUrl}/payment/success?order_id=${encodeURIComponent(orderId)}`, failureRedirectUrl: `${appUrl}/payment/failed?order_id=${encodeURIComponent(orderId)}` });

    return NextResponse.json({
      transactionId: transaction.id,
      orderId,
      redirectUrl: payment.invoiceUrl,
      invoiceId: payment.id,
    });
  } catch (e) {
    // Gagal membuat token — tandai transaksi failed agar tidak menggantung.
    await prisma.transaction
      .update({ where: { id: transaction.id }, data: { status: "FAILED" } })
      .catch(() => {});
    return NextResponse.json(
      { error: `Gagal membuat invoice Xendit: ${(e as Error).message}` },
      { status: 502 }
    );
  }
}