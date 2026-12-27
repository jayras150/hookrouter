import { prisma } from "@/lib/prisma";
import { GatewayError } from "./types";
import { rateLimiter } from "./rate-limit";
import type { ModelConfig } from "./registry";
import { calculateTokenCost, getPricingConfig } from "@/lib/token-multiplier";

export interface HoldResult {
  holdAmount: number;
  holdRef: string;
}

/** Estimasi token input dari teks (sangat kasar untuk hold). */
export function estimateTokens(input: {
  messages?: unknown;
  prompt?: string;
  input?: string;
  maxTokens?: number;
}): { promptTokens: number; maxOutputTokens: number } {
  let text = "";
  if (Array.isArray(input.messages)) {
    text = input.messages
      .map((m) => `${m.role ?? ""}: ${m.content ?? ""}`)
      .join("\n");
  } else if (typeof input.prompt === "string") {
    text = input.prompt;
  } else if (typeof input.input === "string") {
    text = input.input;
  }
  // Appromixasi 4 char/token.
  const promptTokens = Math.max(1, Math.ceil(text.length / 4));
  const maxOutputTokens = input.maxTokens ?? 1024;
  return { promptTokens, maxOutputTokens };
}

export function estimateCostIdr(
  promptTokens: number,
  completionTokens: number,
  model: ModelConfig
): number {
  const inputCost = (promptTokens / 1_000_000) * model.priceInput;
  const outputCost = (completionTokens / 1_000_000) * model.priceOutput;
  return Math.ceil((inputCost + outputCost) * 100) / 100;
}

/**
 * Pre-check + hold saldo (anti-overdraft).
 * Menjalankan transaction: cek user aktif, cek key budget, cek RPM/TPM
 * model, lalu hold saldo (conditional update balance >= hold).
 *
 * Dijalankan SEBELUM memanggil upstream. Catat RequestLog status 402/403/429
 * jika ditolak (untuk audit).
 */
export async function holdBalance(input: {
  userId: string;
  apiKeyId: string;
  model: ModelConfig;
  estimatedPromptTokens: number;
  estimatedMaxOutputTokens: number;
  endpoint: string;
  stream: boolean;
  clientIp: string | null;
}): Promise<HoldResult> {
  const pricing = await getPricingConfig(input.model.id);
  const est = calculateTokenCost({ modelId: input.model.id, promptTokens: input.estimatedPromptTokens, completionTokens: input.estimatedMaxOutputTokens }, pricing).finalCostIdr;
  // Hold = estimasi (bisa 0 untuk model gratis? tetap hold 1 sen simbolik bila 0)
  const holdAmount = est > 0 ? est : 0.01;

  // 1) Rate limit RPM model per key (in-memory bucket).
  const rpmTokens =
    input.model.rpm > 0
      ? 60 / input.model.rpm
      : 0;
  const rlKey = `rpm:${input.apiKeyId}:${input.model.id}`;
  const rl = rateLimiter.consume(rlKey, 1, input.model.rpm, rpmTokens);
  if (rl.limited) {
    throw new GatewayError(
      "RATE_LIMIT_EXCEEDED",
      `Rate limit terlewati. Coba lagi dalam ${rl.retryAfterSeconds} detik.`,
      429
    );
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        // 2) Status user + saldo.
        const user = await tx.user.findUnique({
          where: { id: input.userId },
        });
        if (!user || user.status !== "ACTIVE") {
          throw new GatewayError("USER_SUSPENDED", "Akun tidak aktif.", 403);
        }

        const userRpm = user.rpmLimit ?? input.model.rpm;
        const userTpm = user.tpmLimit;
        const userRl = rateLimiter.consume(`user-rpm:${input.userId}`, 1, userRpm, userRpm / 60);
        if (userRl.limited) throw new GatewayError("USER_RATE_LIMIT_EXCEEDED", `Batas RPM user terlewati. Coba lagi dalam ${userRl.retryAfterSeconds} detik.`, 429);
        if (userTpm != null) {
          const tokenRl = rateLimiter.consume(`user-tpm:${input.userId}`, input.estimatedPromptTokens, userTpm, userTpm / 60);
          if (tokenRl.limited) throw new GatewayError("USER_TOKEN_LIMIT_EXCEEDED", `Batas TPM user terlewati. Coba lagi dalam ${tokenRl.retryAfterSeconds} detik.`, 429);
        }

        // 3) Cek key budget.
        const key = await tx.apiKey.findUnique({
          where: { id: input.apiKeyId },
        });
        if (!key || key.revokedAt) {
          throw new GatewayError("KEY_INVALID", "API key tidak valid.", 401);
        }
        if (key.budgetLimit) {
          const remaining =
            Number(key.budgetLimit) - Number(key.budgetUsed ?? 0);
          if (remaining < holdAmount) {
            throw new GatewayError(
              "KEY_BUDGET_EXCEEDED",
              "Batas anggaran API key tercapai.",
              403
            );
          }
        }

        // 4) HOLD saldo: update atomik hanya jika balance >= hold.
        const held = await tx.user.updateMany({
          where: {
            id: input.userId,
            status: "ACTIVE",
            balance: { gte: holdAmount },
          },
          data: {
            balance: { decrement: holdAmount },
          },
        });
        if (held.count === 0) {
          throw new GatewayError(
            "INSUFFICIENT_BALANCE",
            "Saldo tidak mencukupi untuk melakukan request ini.",
            402
          );
        }

        return { holdAmount, holdRef: `${input.userId}:${Date.now()}:${Math.random()}` };
      },
      { isolationLevel: "Serializable" }
    );
  } catch (e) {
    if (e instanceof GatewayError) throw e;
    throw new GatewayError(
      "HOLD_FAILED",
      `Gagal melakukan hold saldo: ${(e as Error).message}`,
      500
    );
  }
}

/**
 * Reconcile setelah response selesai:
 * - Sukses: debit sesuai biaya aktual, refund selisih hold - cost, catat
 *   budgetUsed key, insert RequestLog.
 * - Gagal: refund penuh hold, catat RequestLog status kesalahan.
 */
export async function reconcile(input: {
  userId: string;
  apiKeyId: string;
  model: ModelConfig;
  holdAmount: number;
  endpoint: string;
  stream: boolean;
  statusCode: number;
  promptTokens: number;
  completionTokens: number;
  cachedTokens?: number;
  latencyMs: number | null;
  errorCode?: string;
  errorMessage?: string;
  upstreamKeyId?: string | null;
  proxyId?: string | null;
}): Promise<void> {
  const pricing = await getPricingConfig(input.model.id);
  const calculated = calculateTokenCost({ modelId: input.model.id, promptTokens: input.promptTokens, completionTokens: input.completionTokens, cachedTokens: input.cachedTokens }, pricing);
  const cost = calculated.finalCostIdr;
  const refund = Math.max(0, input.holdAmount - cost);
  const charge = Math.min(input.holdAmount, cost);

  await prisma.$transaction(
    async (tx) => {
      // Refund selisih; charge cost = biaya sebenarnya.
      if (refund > 0) {
        await tx.user.update({
          where: { id: input.userId },
          data: { balance: { increment: refund } },
        });
      }
      if (charge > 0) {
        await tx.user.update({
          where: { id: input.userId },
          data: { balance: { decrement: charge } },
        });
      }

      if (input.apiKeyId) {
        await tx.apiKey.update({
          where: { id: input.apiKeyId },
          data: { budgetUsed: { increment: charge } },
        });
      }

      if (input.upstreamKeyId) {
        await tx.upstreamKey.update({
          where: { id: input.upstreamKeyId },
          data: {
            usedQuota: { increment: BigInt(input.promptTokens + input.completionTokens) },
          },
        });
      }

      await tx.requestLog.create({
        data: {
          userId: input.userId,
          apiKeyId: input.apiKeyId,
          modelAliasId: input.model.id,
          endpoint: input.endpoint,
          stream: input.stream,
          promptTokens: input.promptTokens,
          completionTokens: input.completionTokens,
          cachedTokens: input.cachedTokens ?? 0,
          billableTokens: calculated.billableTokens,
          latencyMs: input.latencyMs,
          statusCode: input.statusCode,
          costIdr: charge,
          finalCostIdr: calculated.finalCostIdr,
          appliedInputMultiplier: calculated.appliedMultipliers.input,
          appliedOutputMultiplier: calculated.appliedMultipliers.output,
          appliedCachedMultiplier: calculated.appliedMultipliers.cached,
          usdToIdrRateUsed: calculated.usdToIdrRateUsed,
          upstreamKeyId: input.upstreamKeyId,
          proxyId: input.proxyId,
          errorCode: input.errorCode,
          errorMessage: input.errorMessage,
        },
      });
    },
    { isolationLevel: "Serializable" }
  );
}

/** Refund penuh hold saat request gagal total (tidak perlu catat log). */
export async function refundHold(userId: string, holdAmount: number): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { balance: { increment: holdAmount } },
  });
}