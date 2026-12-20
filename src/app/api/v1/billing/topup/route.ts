import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateOrderId } from "@/lib/midtrans";

/** Top-up saldo via Midtrans Snap. Membuat Transaction PENDING + Snap token. */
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

  const orderId = generateOrderId();

  // Simpan transaksi PENDING dulu (idempotency key = orderId unik).
  const transaction = await prisma.transaction.create({
    data: {
      userId: user.userId,
      type: "TOPUP",
      amount,
      status: "PENDING",
      midtransOrderId: orderId,
      idempotencyKey: `topup:${orderId}`,
    },
  });

  // Minta token Snap via Midtrans SDK (di lib/midtrans.ts).
  const { createSnapTransaction, getMidtransClientKey } = await import("@/lib/midtrans");
  try {
    const snap = await createSnapTransaction({
      orderId,
      grossAmount: amount,
      customer: { email: dbUser.email, name: dbUser.name },
      itemDetails: [{ id: "topup", name: "Top-up saldo HookRouter", price: amount, quantity: 1 }],
      metadata: { userId: user.userId, transactionId: transaction.id },
    });

    return NextResponse.json({
      transactionId: transaction.id,
      orderId,
      snapToken: snap.token,
      redirectUrl: snap.redirect_url,
      clientKey: getMidtransClientKey(),
    });
  } catch (e) {
    // Gagal membuat token — tandai transaksi failed agar tidak menggantung.
    await prisma.transaction
      .update({ where: { id: transaction.id }, data: { status: "FAILED" } })
      .catch(() => {});
    return NextResponse.json(
      { error: `Gagal membuat transaksi Midtrans: ${(e as Error).message}` },
      { status: 502 }
    );
  }
}