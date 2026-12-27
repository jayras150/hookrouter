import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Invoice } from "@/generated/prisma/client";

export interface InvoiceWithRelations extends Invoice {
  transaction: {
    midtransOrderId: string | null;
    xenditInvoiceId?: string | null;
    paymentMethod: string | null;
    createdAt: Date;
  };
  user: { name: string; email: string };
}

export async function generateInvoicePdf(
  invoice: InvoiceWithRelations
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const page = doc.addPage([595, 842]); // A4 portrait
  const { width } = page.getSize();
  const margin = 50;

  page.drawText("HOOKROUTER", {
    x: margin,
    y: 790,
    size: 22,
    font: bold,
    color: rgb(0.1, 0.1, 0.1),
  });
  page.drawText("INVOICE", {
    x: width - margin - 90,
    y: 790,
    size: 18,
    font: bold,
    color: rgb(0.3, 0.3, 0.3),
  });

  page.drawText(`No. Invoice : ${invoice.invoiceNumber}`, {
    x: margin,
    y: 745,
    size: 11,
    font,
    color: rgb(0.3, 0.3, 0.3),
  });
  page.drawText(`Tanggal     : ${invoice.createdAt.toLocaleDateString("id-ID")}`, {
    x: margin,
    y: 728,
    size: 11,
    font,
    color: rgb(0.3, 0.3, 0.3),
  });
  page.drawText(
    `Status      : ${invoice.status === "PAID" ? "LUNAS" : invoice.status}`,
    { x: margin, y: 711, size: 11, font: bold, color: rgb(0.2, 0.5, 0.2) }
  );

  page.drawLine({
    start: { x: margin, y: 690 },
    end: { x: width - margin, y: 690 },
    thickness: 1,
    color: rgb(0.85, 0.85, 0.85),
  });

  page.drawText("DITAGIHKAN KEPADA", {
    x: margin,
    y: 665,
    size: 10,
    font: bold,
    color: rgb(0.4, 0.4, 0.4),
  });
  page.drawText(invoice.user.name, {
    x: margin,
    y: 647,
    size: 12,
    font,
  });
  page.drawText(invoice.user.email, {
    x: margin,
    y: 630,
    size: 10,
    font,
    color: rgb(0.4, 0.4, 0.4),
  });

  // Tabel ringkas.
  let y = 560;
  page.drawText("Deskripsi", { x: margin, y, size: 11, font: bold });
  page.drawText("Jumlah (IDR)", {
    x: width - margin - 120,
    y,
    size: 11,
    font: bold,
  });
  y -= 20;

  const desc =
    (invoice.transaction.xenditInvoiceId ?? invoice.transaction.midtransOrderId) != null
      ? `Top-up saldo — Order ${invoice.transaction.xenditInvoiceId ?? invoice.transaction.midtransOrderId}`
      : "Top-up saldo HookRouter";
  page.drawText(desc, { x: margin, y, size: 11, font });
  page.drawText(formatIdr(Number(invoice.amount)), {
    x: width - margin - 120,
    y,
    size: 11,
    font,
  });
  y -= 30;

  page.drawLine({
    start: { x: margin, y: y + 12 },
    end: { x: width - margin, y: y + 12 },
    thickness: 0.5,
    color: rgb(0.85, 0.85, 0.85),
  });

  page.drawText("TOTAL", { x: margin, y, size: 13, font: bold });
  page.drawText(formatIdr(Number(invoice.amount)), {
    x: width - margin - 120,
    y,
    size: 13,
    font: bold,
  });

  // Catatan bawah.
  page.drawText("Terima kasih telah menggunakan HookRouter.", {
    x: margin,
    y: 100,
    size: 10,
    font,
    color: rgb(0.5, 0.5, 0.5),
  });

  return doc.save();
}

function formatIdr(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(n);
}