ALTER TABLE "Transaction" ADD COLUMN "xenditInvoiceId" TEXT;
CREATE UNIQUE INDEX "Transaction_xenditInvoiceId_key" ON "Transaction"("xenditInvoiceId");