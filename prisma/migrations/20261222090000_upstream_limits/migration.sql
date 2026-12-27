ALTER TABLE "UpstreamKey" ADD COLUMN "rateLimitPerMinute" INTEGER;
ALTER TABLE "UpstreamKey" ADD COLUMN "maxUsageUsdPerDay" DECIMAL(18,2);
ALTER TABLE "UpstreamKey" ADD COLUMN "usageUsdToday" DECIMAL(18,2) NOT NULL DEFAULT 0;
ALTER TABLE "UpstreamKey" ADD COLUMN "usageDayKey" TEXT;