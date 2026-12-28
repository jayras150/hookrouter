import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto";
import { GatewayError } from "./types";
import type { ProxyProtocol, ProxyStatus } from "./types";

export interface ProxyRecord {
  id: string;
  url: string; // plaintext (decrypted)
  safeUrl: string;
  protocol: ProxyProtocol;
  status: ProxyStatus;
  latencyMs: number | null;
  active: boolean;
  cooldownUntil: Date | null;
  consecutiveFailures: number;
}

const COOLDOWN_MS = 60_000;
const MAX_CONSECUTIVE_FAILURES = 3;

/**
 * Pool selector fail-closed.
 * Hanya proxy HEALTHY/DEGRADED dan aktif (serta tidak dalam cooldown)
 * yang boleh dipakai. Jika tidak ada → throw GatewayError 503 NO_HEALTHY_PROXY.
 * Round-robin pointer per proses untuk beban merata (single-instance).
 */
class ProxyPool {
  private pointer = 0;
  private cache: ProxyRecord[] | null = null;
  private cacheAt = 0;
  private readonly ttlMs = 15_000;

  async refresh(force = false): Promise<ProxyRecord[]> {
    if (!force && this.cache && Date.now() - this.cacheAt < this.ttlMs) {
      return this.cache;
    }
    const rows = await prisma.proxyNode.findMany({
      where: { active: true },
      orderBy: { id: "asc" },
    });
    const records: ProxyRecord[] = rows.map((r) => {
      let url: string;
      try {
        url = decryptSecret(r.urlEncrypted);
      } catch {
        url = "";
      }
      return {
        id: r.id,
        url,
        safeUrl: redactSafe(r.urlEncrypted),
        protocol: r.protocol as ProxyProtocol,
        status: r.status as ProxyStatus,
        latencyMs: r.latencyMs,
        active: r.active,
        cooldownUntil: r.cooldownUntil,
        consecutiveFailures: r.consecutiveFailures,
      };
    });
    this.cache = records;
    this.cacheAt = Date.now();
    return records;
  }

  /**
   * Pilih proxy sehat berikutnya secara round-robin.
   * Fail-closed: tidak ada fallback ke koneksi langsung.
   */
  async pick(): Promise<ProxyRecord> {
    const records = await this.refresh();
    const now = new Date();

    const eligible = records.filter(
      (p) =>
        p.active &&
        (p.status === "HEALTHY" || p.status === "DEGRADED") &&
        (!p.cooldownUntil || p.cooldownUntil <= now)
    );

    if (eligible.length === 0) {
          throw new GatewayError(
            "NO_HEALTHY_PROXY",
            "Tidak ada proxy sehat yang tersedia (fail-closed).",
            503
          );
    }

    const idx = this.pointer % eligible.length;
    this.pointer += 1;
    return eligible[idx];
  }
}

function redactSafe(urlEncrypted: string): string {
  try {
    const url = decryptSecret(urlEncrypted);
    const m = /^(https?|socks5h?):\/\/([^:/@]+):\d+$/.exec(url);
    if (m) return m[0];
    return "[redacted]";
  } catch {
    return "[invalid]";
  }
}

export const proxyPool = new ProxyPool();
export { COOLDOWN_MS, MAX_CONSECUTIVE_FAILURES };