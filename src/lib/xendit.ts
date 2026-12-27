import { randomBytes, timingSafeEqual } from "node:crypto";

export class XenditError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "XenditError";
  }
}

function required(name: "XENDIT_SECRET_KEY" | "XENDIT_CALLBACK_TOKEN") {
  const value = process.env[name];
  if (!value) throw new XenditError(`${name} belum dikonfigurasi`);
  return value;
}

function baseUrl() {
  return (process.env.XENDIT_API_BASE_URL ?? "https://api.xendit.co").replace(/\/+$/, "");
}

export function generateXenditInvoiceId() {
  return `HR-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function createXenditInvoice(input: {
  externalId: string;
  amount: number;
  payerEmail: string;
  description: string;
  invoiceDurationSeconds?: number;
  successRedirectUrl: string;
  failureRedirectUrl: string;
}): Promise<{ id: string; invoiceUrl: string; expiryDate?: string }> {
  const response = await fetch(`${baseUrl()}/v2/invoices`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${required("XENDIT_SECRET_KEY")}:`).toString("base64")}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      external_id: input.externalId,
      amount: input.amount,
      payer_email: input.payerEmail,
      description: input.description,
      invoice_duration: input.invoiceDurationSeconds ?? 86400,
      success_redirect_url: input.successRedirectUrl,
      failure_redirect_url: input.failureRedirectUrl,
    }),
  });
  const json = await response.json().catch(() => null) as { id?: string; invoice_url?: string; expiry_date?: string; message?: string } | null;
  if (!response.ok || !json?.id || !json.invoice_url) {
    throw new XenditError(`Xendit gagal (${response.status}): ${json?.message ?? "response tidak valid"}`);
  }
  return { id: json.id, invoiceUrl: json.invoice_url, expiryDate: json.expiry_date };
}

export function verifyXenditCallback(receivedToken: string | null) {
  if (!receivedToken) return false;
  const expected = Buffer.from(required("XENDIT_CALLBACK_TOKEN"));
  const actual = Buffer.from(receivedToken);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}