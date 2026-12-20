import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export class MidtransError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MidtransError";
  }
}

export interface MidtransSnapResponse {
  token: string;
  redirect_url: string;
}

function snapBaseUrl(): string {
  const url = process.env.MIDTRANS_SNAP_BASE_URL;
  if (!url) throw new MidtransError("MIDTRANS_SNAP_BASE_URL belum dikonfigurasi");
  return url.replace(/\/+$/, "");
}

function serverKey(): string {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new MidtransError("MIDTRANS_SERVER_KEY belum dikonfigurasi");
  return key;
}

function clientKey(): string {
  const key = process.env.MIDTRANS_CLIENT_KEY;
  if (!key) throw new MidtransError("MIDTRANS_CLIENT_KEY belum dikonfigurasi");
  return key;
}

export function getMidtransClientKey(): string {
  return clientKey();
}

/**
 * Buat transaksi Snap. `orderId` harus unik per transaksi.
 */
export async function createSnapTransaction(input: {
  orderId: string;
  grossAmount: number;
  customer: { email: string; name: string };
  itemDetails: { id: string; name: string; price: number; quantity: number }[];
  metadata?: Record<string, string>;
}): Promise<MidtransSnapResponse> {
  const body = {
    transaction_details: {
      order_id: input.orderId,
      gross_amount: input.grossAmount,
    },
    item_details: input.itemDetails,
    customer_details: input.customer,
    credit_card: { secure: true },
    metadata: input.metadata,
  };

  const res = await fetch(`${snapBaseUrl()}/transactions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${Buffer.from(`${serverKey()}:`).toString("base64")}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new MidtransError(`Midtrans Snap gagal (${res.status}): ${text.slice(0, 300)}`);
  }

  const json = (await res.json()) as MidtransSnapResponse;
  return json;
}

/**
 * Verifikasi signature webhook Midtrans:
 * SHA512(order_id + status_code + gross_amount + server_key)
 */
export function verifyMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  signatureKey: string
): boolean {
  const payload = `${orderId}${statusCode}${grossAmount}${serverKey()}`;
  const expected = createHmac("sha512", serverKey()).update(payload).digest("hex");
  const actual = signatureKey.toLowerCase();
  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(actual, "hex");
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

export function extractMidtransOrderId(req: NextRequest): string | null {
  return req.nextUrl.searchParams.get("order_id");
}

export function generateOrderId(): string {
  const ts = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  return `HR-${ts}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export { serverKey, clientKey };