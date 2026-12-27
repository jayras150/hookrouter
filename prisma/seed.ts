import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { encryptSecret } from "../src/lib/crypto";

const prisma = new PrismaClient();

// Enkripsi dummy key/proxy dengan kunci dari env. Ganti di Admin UI.
function enc(p: string): string {
  return encryptSecret(p);
}

async function main() {
  console.log("[seed] Memulai...");

  // ---- 1. Users ----
  const admin = await prisma.user.upsert({
    where: { clerkId: "user_2demo_admin" },
    update: {},
    create: {
      clerkId: "user_2demo_admin",
      email: "admin@hookrouter.id",
      name: "Admin HookRouter",
      role: "ADMIN",
      balance: 10_000_000,
      alertSetting: { create: {} },
    },
  });

  const clientA = await prisma.user.upsert({
    where: { clerkId: "user_2demo_client_a" },
    update: {},
    create: {
      clerkId: "user_2demo_client_a",
      email: "client.a@example.com",
      name: "Client A",
      balance: 1_250_000,
      alertSetting: { create: { lowBalanceThreshold: 100_000, usagePercentThreshold: 80 } },
    },
  });

  const clientB = await prisma.user.upsert({
    where: { clerkId: "user_2demo_client_b" },
    update: {},
    create: {
      clerkId: "user_2demo_client_b",
      email: "client.b@example.com",
      name: "Client B",
      balance: 350_000,
      alertSetting: { create: { lowBalanceThreshold: 50_000, usagePercentThreshold: 75 } },
    },
  });

  // ---- 2. Model Alias (masking) ----
  const modelDefs = [
    {
      slug: "claude-3-5-sonnet",
      name: "Claude 3.5 Sonnet",
      category: "CHAT",
      contextWindow: 200_000,
      maxOutputTokens: 8192,
      defaultTemperature: 0.7,
      priceInput: 4000,
      priceOutput: 12000,
    },
    {
      slug: "claude-3-5-haiku",
      name: "Claude 3.5 Haiku",
      category: "CHAT",
      contextWindow: 200_000,
      maxOutputTokens: 4096,
      defaultTemperature: 0.7,
      priceInput: 1000,
      priceOutput: 5000,
    },
    {
      slug: "gpt-4o",
      name: "GPT-4o",
      category: "CHAT",
      contextWindow: 128_000,
      maxOutputTokens: 4096,
      defaultTemperature: 0.7,
      priceInput: 3500,
      priceOutput: 12000,
    },
    {
      slug: "gpt-4o-mini",
      name: "GPT-4o mini",
      category: "CHAT",
      contextWindow: 128_000,
      maxOutputTokens: 4096,
      defaultTemperature: 0.7,
      priceInput: 200,
      priceOutput: 600,
    },
    {
      slug: "deepseek-chat",
      name: "DeepSeek Chat",
      category: "CHAT",
      contextWindow: 64_000,
      maxOutputTokens: 8192,
      defaultTemperature: 0.8,
      priceInput: 500,
      priceOutput: 2500,
    },
    {
      slug: "glm-4-plus",
      name: "GLM-4 Plus",
      category: "CHAT",
      contextWindow: 128_000,
      maxOutputTokens: 4096,
      defaultTemperature: 0.7,
      priceInput: 800,
      priceOutput: 2500,
    },
    {
      slug: "minimax-text-01",
      name: "MiniMax Text-01",
      category: "CHAT",
      contextWindow: 1_000_000,
      maxOutputTokens: 8000,
      defaultTemperature: 0.7,
      priceInput: 600,
      priceOutput: 3000,
    },
    {
      slug: "gpt-4o-vision",
      name: "GPT-4o Vision",
      category: "VISION",
      contextWindow: 128_000,
      maxOutputTokens: 4096,
      defaultTemperature: 0.7,
      priceInput: 5000,
      priceOutput: 15000,
    },
    {
      slug: "deepseek-vl",
      name: "DeepSeek VL",
      category: "VISION",
      contextWindow: 32_000,
      maxOutputTokens: 2048,
      defaultTemperature: 0.7,
      priceInput: 1200,
      priceOutput: 3000,
    },
  ];

  for (const m of modelDefs) {
    await prisma.modelAlias.upsert({
      where: { slug: m.slug },
      update: {},
      create: {
        slug: m.slug,
        name: m.name,
        description: `Model layanan untuk ${m.slug}`,
        category: m.category as "CHAT" | "VISION" | "EMBEDDING",
        upstreamModel: m.name.includes("Vision") || m.slug === "deepseek-vl"
          ? "solar-pro-4" // contoh mapping vision -> lebih besar
          : m.priceInput >= 3000
            ? "solar-pro-4"
            : "solar-mini-4",
        contextWindow: m.contextWindow,
        maxOutputTokens: m.maxOutputTokens,
        defaultTemperature: m.defaultTemperature,
        rpm: 60,
        tpm: 1_000_000,
        priceInput: m.priceInput,
        priceOutput: m.priceOutput,
        systemGuardEnabled: true,
      },
    });
  }

  // ---- 3. Upstream API key pool (dummy, terenkripsi) ----
  // Ganti dengan key asli via Admin UI → Upstream Key Pool.
  const upstreamKeys = [
    { provider: "SOLAR_MINI_4", label: "mini-key-1", key: "sk-test-upstage-mini-0001" },
    { provider: "SOLAR_MINI_4", label: "mini-key-2", key: "sk-test-upstage-mini-0002" },
    { provider: "SOLAR_PRO_4", label: "pro-key-1", key: "sk-test-upstage-pro-0001" },
    { provider: "SOLAR_PRO_4", label: "pro-key-2", key: "sk-test-upstage-pro-0002" },
  ];
  for (const k of upstreamKeys) {
    await prisma.upstreamKey.upsert({
      where: { id: `${k.provider.toLowerCase()}-${k.label}` },
      update: {},
      create: {
        id: `${k.provider.toLowerCase()}-${k.label}`,
        provider: k.provider as "SOLAR_MINI_4" | "SOLAR_PRO_4",
        label: k.label,
        encryptedKey: enc(k.key),
        quotaLimit: 100_000_000n,
      },
    });
  }

  // ---- 4. Proxy pool (dummy, terenkripsi — GANTI dengan proxy asli) ----
  // Semua contoh ini akan berstatus DEAD setelah health check pertama
  // (fail-closed). Admin menggantinya lewat Admin UI → Proxy Pool.
  const proxyUrls = [
    "http://user:pass@proxy-1.example.com:8080",
    "http://proxy-2.example.com:3128",
    "https://user:pass@proxy-3.example.com:443",
    "https://proxy-4.example.com:8443",
    "socks5://user:pass@proxy-5.example.com:1080",
    "socks5://proxy-6.example.com:1080",
    "socks5h://user:pass@proxy-7.example.com:1080",
    "socks5h://proxy-8.example.com:1080",
  ];
  for (const [i, url] of proxyUrls.entries()) {
    await prisma.proxyNode.upsert({
      where: { id: `proxy-seed-${i + 1}` },
      update: {},
      create: {
        id: `proxy-seed-${i + 1}`,
        urlEncrypted: enc(url),
        protocol: (url.startsWith("https")
          ? "HTTPS"
          : url.startsWith("socks5h")
            ? "SOCKS5H"
            : url.startsWith("socks5")
              ? "SOCKS5"
              : "HTTP") as "HTTP" | "HTTPS" | "SOCKS5" | "SOCKS5H",
        status: "UNKNOWN",
      },
    });
  }

  // ---- 5. API keys client ----
  const { hashApiKey } = await import("../src/lib/crypto");
  await prisma.apiKey.upsert({
    where: { keyHash: hashApiKey("sk-hr-demo-key-client-a-0001") },
    update: {},
    create: {
      userId: clientA.id,
      name: "Production",
      keyHash: hashApiKey("sk-hr-demo-key-client-a-0001"),
      keyPrefix: "sk-hr-demo",
      budgetLimit: 500_000,
      expiresAt: new Date(Date.now() + 365 * 86400_000),
    },
  });

  // ---- 6. Request logs historis ----
  // Jangan membuat log placeholder. RequestLog harus berasal dari traffic gateway nyata.
  /*
  const claude = await prisma.modelAlias.findUnique({ where: { slug: "claude-3-5-sonnet" } });
  const gptMini = await prisma.modelAlias.findUnique({ where: { slug: "gpt-4o-mini" } });
  const deepseek = await prisma.modelAlias.findUnique({ where: { slug: "deepseek-chat" } });
  const models = [claude, gptMini, deepseek].filter(Boolean) as NonNullable<typeof claude>[];

  const logCount = await prisma.requestLog.count();
  if (logCount === 0) {
    const now = Date.now();
    for (let d = 6; d >= 0; d--) {
      const reqsPerDay = 12 + ((d * 3) % 8);
      for (let i = 0; i < reqsPerDay; i++) {
        const model = models[i % models.length];
        const isOk = (i + d) % 10 !== 0; // 10% error rate
        const promptTokens = 200 + ((i * 37) % 1500);
        const completionTokens = 100 + ((i * 53) % 1200);
        const inputCost = (promptTokens / 1e6) * Number(model!.priceInput);
        const outputCost = (completionTokens / 1e6) * Number(model!.priceOutput);
          const createdAt = new Date(now - d * 86400_000 - i * 3600_000);

          await prisma.requestLog.create({
          data: {
            userId: d % 2 === 0 ? clientA.id : clientB.id,
            modelAliasId: model!.id,
            endpoint: "/v1/chat/completions",
            stream: i % 3 === 0,
            promptTokens,
            completionTokens,
            latencyMs: 300 + ((i * 97) % 2000),
            statusCode: isOk ? 200 : (i * d) % 4 === 0 ? 429 : 500,
            costIdr: inputCost + outputCost,
            errorCode: isOk ? null : "UPSTREAM_ERROR",
              createdAt,
          },
        });
      }
    }
    console.log(`[seed] ${logCount + 7 * 14} request logs dibuat`);
  }
  */

  // ---- 7. Transaksi top-up + invoice (dummy) ----
  const txCount = await prisma.transaction.count();
  if (txCount === 0) {
    const tx = await prisma.transaction.create({
      data: {
        userId: clientA.id,
        type: "TOPUP",
        amount: 500_000,
        status: "SUCCESS",
        midtransOrderId: "HR-SEED-0001",
        idempotencyKey: "seed:HR-SEED-0001",
        paymentMethod: "gopay",
        paidAt: new Date(Date.now() - 3 * 86400_000),
      },
    });
    await prisma.invoice.create({
      data: {
        invoiceNumber: "INV-20260101-DEMOA1",
        userId: clientA.id,
        transactionId: tx.id,
        amount: 500_000,
        status: "PAID",
        paidAt: tx.paidAt,
      },
    });
    await prisma.transaction.create({
      data: {
        userId: clientB.id,
        type: "TOPUP",
        amount: 300_000,
        status: "PENDING",
        midtransOrderId: "HR-SEED-0002",
        idempotencyKey: "seed:HR-SEED-0002",
      },
    });
  }

  console.log(`[seed] Admin: ${admin.email} | Client A: ${clientA.email} | Client B: ${clientB.email}`);
  console.log("[seed] Selesai. Ganti upstream key & proxy dengan yang asli via Admin UI.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());