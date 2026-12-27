CREATE TABLE "CreditPlan" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "amountIdr" DECIMAL(18,2) NOT NULL,
  "tokenCredits" BIGINT NOT NULL,
  "accent" TEXT NOT NULL DEFAULT '#00fff1',
  "active" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CreditPlan_pkey" PRIMARY KEY ("id")
);

INSERT INTO "CreditPlan" ("id", "name", "description", "amountIdr", "tokenCredits", "accent", "active", "sortOrder", "updatedAt") VALUES
('plan-starter', 'Starter', 'Untuk mencoba gateway', 100000, 1000000, '#00fff1', true, 1, CURRENT_TIMESTAMP),
('plan-builder', 'Builder', 'Untuk project kecil', 250000, 3000000, '#ff2975', true, 2, CURRENT_TIMESTAMP),
('plan-scale', 'Scale', 'Untuk traffic rutin', 500000, 7500000, '#7c3aed', true, 3, CURRENT_TIMESTAMP),
('plan-pro', 'Pro', 'Untuk workload produksi', 1000000, 16000000, '#f59e0b', true, 4, CURRENT_TIMESTAMP);