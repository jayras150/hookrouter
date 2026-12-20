import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto";
import { GatewayError } from "./types";

export type UpstreamProviderName = "SOLAR_MINI_4" | "SOLAR_PRO_4";

export interface UpstreamKeyConfig {
  id: string;
  apiKey: string;
  provider: UpstreamProviderName;
  label: string | null;
}

const FAILURE_SKIP_THRESHOLD = 3;
const SKIP_WINDOW_MS = 60_000;

/**
 * Key pool per provider dengan:
 * - Round-robin (pointer in-memory per provider)
 * - Failover: key dengan ≥3 kegagalan beruntun di-skip selama cooldown
 * - Decrypt on-demand (hanya key yang terpilih)
 */
class UpstreamKeyPool {
  private pointer: Record<UpstreamProviderName, number> = {
    SOLAR_MINI_4: 0,
    SOLAR_PRO_4: 0,
  };

  private failures: Map<string, { count: number; skipUntil: number }> =
    new Map();

  /** Ambil semua key aktif yang tidak sedang dalam cooldown kegagalan. */
  async eligible(
    provider: UpstreamProviderName
  ): Promise<UpstreamKeyConfig[]> {
    const rows = await prisma.upstreamKey.findMany({
      where: { active: true, provider },
      orderBy: { createdAt: "asc" },
    });
    const now = Date.now();
    const out: UpstreamKeyConfig[] = [];
    for (const r of rows) {
      const f = this.failures.get(r.id);
      if (f && f.count >= FAILURE_SKIP_THRESHOLD && f.skipUntil > now) {
        continue; // skip sementara
      }
      let decrypted: string;
      try {
        decrypted = decryptSecret(r.encryptedKey);
      } catch {
        continue; // key corrupt — lewati
      }
      out.push({
        id: r.id,
        apiKey: decrypted,
        provider: r.provider,
        label: r.label,
      });
    }
    return out;
  }

  /** Pilih key berikutnya secara round-robin; null bila tidak ada yang layak. */
  async pick(
    provider: UpstreamProviderName
  ): Promise<UpstreamKeyConfig | null> {
    const eligible = await this.eligible(provider);
    if (eligible.length === 0) return null;
    const idx = this.pointer[provider] % eligible.length;
    this.pointer[provider] = (this.pointer[provider] + 1) % eligible.length;
    return eligible[idx];
  }

  async pickMany(
    provider: UpstreamProviderName,
    count: number
  ): Promise<UpstreamKeyConfig[]> {
    const eligible = await this.eligible(provider);
    const picked: UpstreamKeyConfig[] = [];
    const seen = new Set<string>();
    let guard = 0;
    while (picked.length < count && guard < eligible.length * 2 && eligible.length > 0) {
      guard++;
      const idx = this.pointer[provider] % eligible.length;
      this.pointer[provider] = (this.pointer[provider] + 1) % eligible.length;
      const key = eligible[idx];
      if (seen.has(key.id)) continue;
      seen.add(key.id);
      picked.push(key);
    }
    return picked;
  }

  markSuccess(id: string) {
    this.failures.delete(id);
    prisma.upstreamKey
      .update({
        where: { id },
        data: { failCount: 0, lastFailedAt: null },
      })
      .catch(() => {}); // best-effort
  }

  markFailure(id: string) {
    const cur = this.failures.get(id) ?? { count: 0, skipUntil: 0 };
    const count = cur.count + 1;
    const skipUntil =
      count >= FAILURE_SKIP_THRESHOLD
        ? Date.now() + SKIP_WINDOW_MS
        : cur.skipUntil;
    this.failures.set(id, { count, skipUntil });
    prisma.upstreamKey
      .update({
        where: { id },
        data: { failCount: { increment: 1 }, lastFailedAt: new Date() },
      })
      .catch(() => {});
  }

  /** Buang total kegagalan (mis. setelah admin merotasi key manual). */
  reset(id: string) {
    this.failures.delete(id);
  }
}

export const upstreamKeyPool = new UpstreamKeyPool();

export { FAILURE_SKIP_THRESHOLD, SKIP_WINDOW_MS, GatewayError };

/**
 * Helper: jalankan `attempt(key)` dengan failover ke key berikutnya
 * saat upstream mengembalikan 429/5xx. Setelah semua key gagal,
 * lemparkan error terakhir.
 */
export async function withKeyFailover<T>(
  provider: UpstreamProviderName,
  attempt: (key: UpstreamKeyConfig) => Promise<T>
): Promise<T> {
  const seen = new Set<string>();
  let lastError: unknown = null;

  for (let i = 0; i < 24; i++) {
    const key = await upstreamKeyPool.pick(provider);
    if (!key || seen.has(key.id)) break;
    seen.add(key.id);
    try {
      const result = await attempt(key);
      upstreamKeyPool.markSuccess(key.id);
      return result;
    } catch (e) {
      lastError = e;
      const status =
          e instanceof GatewayError ? e.status : (e as { status?: number })?.status ?? 0;
        const isUpstreamFailure =
          e instanceof GatewayError && e.code === "UPSTREAM_ERROR";

        // Hanya rotasi key saat kegagalan benar-benar dari upstream (429/5xx).
        // Kesalahan proxy/jaringan (mis. NO_HEALTHY_PROXY) bukan masalah key → break.
        if (status === 429 || (status >= 500 && isUpstreamFailure)) {
        upstreamKeyPool.markFailure(key.id);
        continue; // coba key berikutnya
      }
        break; // error 4xx/proxy lain — bukan masalah key, langsung keluar
    }
  }

  throw (
    lastError ??
    new GatewayError(
      "NO_UPSTREAM_KEY",
      "Tidak ada upstream key yang berhasil.",
      503
    )
  );
}