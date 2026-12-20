import "dotenv/config";
import cron from "node-cron";
import { prisma } from "../src/lib/prisma";
import { probeAllProxies } from "../src/lib/gateway/proxy-health";

/**
 * Service worker terpisah (jalankan via `npm run worker`).
 * Bertanggung jawab atas tugas periodik agar tidak hidup di proses web
 * & tidak terduplikasi saat multi-replica:
 *  - Health check proxy pool (interval)
 *  - Notifikasi alert (saldo rendah / usage threshold)
 */
console.log("[worker] HookRouter worker dimulai");

const HEALTH_INTERVAL_MINUTES =
  Number(process.env.WORKER_HEALTH_CHECK_INTERVAL_MS ?? 60_000) / 60_000;
const ALERT_INTERVAL_MINUTES =
  Number(process.env.WORKER_ALERT_INTERVAL_MS ?? 60_000) / 60_000;

async function runHealthCheck() {
  console.log("[worker] Health check semua proxy...");
  const start = Date.now();
  try {
    const results = await probeAllProxies();
    const healthy = results.filter((r) => r.status === "HEALTHY").length;
    const degraded = results.filter((r) => r.status === "DEGRADED").length;
    const dead = results.filter((r) => r.status === "DEAD").length;
    console.log(
      `[worker] Selesai dalam ${Date.now() - start}ms → healthy=${healthy} degraded=${degraded} dead=${dead}`
    );
  } catch (e) {
    console.error("[worker] Gagal health check:", (e as Error).message);
  }
}

async function runAlerts() {
  console.log("[worker] Memeriksa alert saldo & usage...");
  try {
    const users = await prisma.user.findMany({
      where: { status: "ACTIVE" },
      include: { alertSetting: true },
    });
    for (const u of users) {
      const setting = u.alertSetting;
      if (!setting || !setting.alertEmailEnabled) continue;

      const balance = Number(u.balance);
      const lowThreshold = Number(setting.lowBalanceThreshold);

      if (balance <= lowThreshold) {
        const exists = await prisma.notification.findFirst({
          where: {
            userId: u.id,
            type: "balance_low",
            createdAt: { gte: new Date(Date.now() - 6 * 3600_000) },
          },
        });
        if (!exists) {
          await prisma.notification.create({
            data: {
              userId: u.id,
              type: "balance_low",
              title: "Saldo Menipis",
              message: `Saldo Anda tersisa ${balance.toLocaleString("id-ID")}. Lakukan top-up agar layanan tetap berjalan.`,
            },
          });
          console.log(`[worker] Notifikasi balance_low untuk ${u.email}`);
          // TODO: kirim email nyata (mis. via Resend) di sini.
        }
      }

      if (setting.usagePercentThreshold) {
        const monthStart = new Date(
          new Date().getFullYear(),
          new Date().getMonth(),
          1
        );
        const agg = await prisma.requestLog.aggregate({
          _sum: { costIdr: true },
          where: { userId: u.id, createdAt: { gte: monthStart } },
        });
        const totalIdr = Number(agg._sum.costIdr ?? 0);
        const capacity = 1_000_000; // Rp1jt contoh kapasitas bulanan (real: pakai paket/kuota)
        const pct = (totalIdr / capacity) * 100;
        if (pct >= setting.usagePercentThreshold) {
          const exists = await prisma.notification.findFirst({
            where: {
              userId: u.id,
              type: "usage_threshold",
              createdAt: { gte: new Date(Date.now() - 24 * 3600_000) },
            },
          });
          if (!exists) {
            await prisma.notification.create({
              data: {
                userId: u.id,
                type: "usage_threshold",
                title: "Penggunaan Mendekati Batas",
                message: `Penggunaan bulan ini sudah ${pct.toFixed(0)}% dari kapasitas.`,
              },
            });
            console.log(`[worker] Notifikasi usage_threshold untuk ${u.email}`);
          }
        }
      }
    }
  } catch (e) {
    console.error("[worker] Gagal alert:", (e as Error).message);
  }
}

// Jadwal.
if (HEALTH_INTERVAL_MINUTES >= 1) {
  cron.schedule(`*/${Math.floor(HEALTH_INTERVAL_MINUTES)} * * * *`, runHealthCheck);
  console.log(`[worker] Health check terjadwal tiap ${HEALTH_INTERVAL_MINUTES} menit`);
} else {
  cron.schedule("*/1 * * * *", runHealthCheck);
  console.log("[worker] Health check terjadwal tiap 1 menit");
}

if (ALERT_INTERVAL_MINUTES >= 1) {
  cron.schedule(`*/${Math.floor(ALERT_INTERVAL_MINUTES)} * * * *`, runAlerts);
  console.log(`[worker] Alert terjadwal tiap ${ALERT_INTERVAL_MINUTES} menit`);
} else {
  cron.schedule("*/1 * * * *", runAlerts);
  console.log("[worker] Alert terjadwal tiap 1 menit");
}

// Jalankan sekali saat startup agar status cepat terisi.
setTimeout(() => {
  runHealthCheck();
  runAlerts();
}, 2000);

process.on("SIGTERM", async () => {
  console.log("[worker] Shutdown...");
  await prisma.$disconnect();
  process.exit(0);
});