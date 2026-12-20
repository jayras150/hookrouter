import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateInvoicePdf } from "@/lib/invoice";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  // Data isolation: hanya invoice milik user ini.
  const invoice = await prisma.invoice.findFirst({
    where: { id, userId: user.userId },
    include: {
      transaction: true,
      user: { select: { name: true, email: true } },
    },
  });
  if (!invoice) {
    return NextResponse.json({ error: "Invoice tidak ditemukan." }, { status: 404 });
  }

  try {
    const pdfBytes = await generateInvoicePdf(invoice);
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="invoice-${invoice.invoiceNumber}.pdf"`,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: `Gagal generate PDF: ${(e as Error).message}` },
      { status: 500 }
    );
  }
}