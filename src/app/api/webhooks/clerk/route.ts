import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { prisma } from "@/lib/prisma";

/**
 * Webhook Clerk — sinkronisasi user (upsert idempotent).
 * Verifikasi signature Svix; ledger WebhookEvent mencegah duplikat.
 */
export async function POST(request: Request) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CLERK_WEBHOOK_SECRET belum dikonfigurasi" }, { status: 500 });
  }

  const headers = request.headers;
  const svixId = headers.get("svix-id");
  const svixTimestamp = headers.get("svix-timestamp");
  const svixSignature = headers.get("svix-signature");
  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing svix headers" }, { status: 400 });
  }

  const rawBody = await request.text();
  let payload: { type?: string; data?: Record<string, unknown> };
  try {
    const wh = new Webhook(secret);
      const verified = wh.verify(rawBody, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
      });
      payload = verified as unknown as {
        type?: string;
        data?: Record<string, unknown>;
      };
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const eventId = payload.data?.id ? String(payload.data.id) : `${payload.type}:${Date.now()}`;
  const existing = await prisma.webhookEvent.findUnique({
    where: { source_eventId: { source: "clerk", eventId } },
  });
  if (existing) {
    return NextResponse.json({ ok: true, ignored: "duplicate" });
  }

  const data = payload.data ?? {};
  const clerkId = String(data.id ?? "");
  if (!clerkId) return NextResponse.json({ ok: true, ignored: "no-id" });

  if (payload.type === "user.deleted") {
    await prisma.user.deleteMany({ where: { clerkId } });
    await prisma.webhookEvent.create({ data: { source: "clerk", eventId } });
    return NextResponse.json({ ok: true });
  }

  if (
    ["user.created", "user.updated"].includes(payload.type ?? "") ||
    ["session.created"].includes(payload.type ?? "")
  ) {
    const emailObj = (data.email_addresses as Array<{ email_address?: string }> | undefined)?.[0];
    const email = emailObj?.email_address ?? String(data.primary_email_address_id ?? "");
    const name = String(
      data.first_name ? `${data.first_name} ${data.last_name ?? ""}`.trim() : (data.username ?? "Pengguna")
    );
    const imageUrl = data.image_url ? String(data.image_url) : null;

    await prisma.user.upsert({
      where: { clerkId },
      update: { email, name, imageUrl },
      create: {
        clerkId,
        email,
        name,
        imageUrl,
        alertSetting: { create: {} },
      },
    });
  }

  try {
    await prisma.webhookEvent.create({ data: { source: "clerk", eventId } });
  } catch {
    /* race: duplicate sudah dicek */
  }

  return NextResponse.json({ ok: true });
}