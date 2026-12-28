import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto";
import { createTransport } from "./transports";
import { proxyPool } from "./proxy-pool";
import { GatewayError } from "./types";
import type { ProxyProtocol } from "./types";

export interface ProxyHealthResult {
  id: string;
  protocol: ProxyProtocol;
  safeUrl: string;
  status: "HEALTHY" | "DEGRADED" | "DEAD";
  latencyMs: number | null;
  error?: string;
}

function targetUrl(): string {
  return (
    process.env.UPSTREAM_SOLAR_BASE_URL?.replace(/\/+$/, "") ??
    "https://api.upstage.ai/v1/solar"
  );
}

/**
 * Probe satu proxy aktif: kirim request HEAD ke upstream melalui proxy.
 * On failure → DEGRADED/DEAD + cooldown, catat lastError.
 */
export async function probeProxy(id: string): Promise<ProxyHealthResult> {
  const node = await prisma.proxyNode.findUnique({ where: { id } });
  if (!node) throw new GatewayError("PROXY_NOT_FOUND", "Proxy tidak ditemukan.", 404);

  let rawUrl: string;
  try {
    rawUrl = decryptSecret(node.urlEncrypted);
  } catch (e) {
    await markFail(id, node.consecutiveFailures, (e as Error).message);
    return {
      id,
      protocol: node.protocol as ProxyProtocol,
      safeUrl: "[invalid]",
      status: "DEAD",
      latencyMs: null,
      error: (e as Error).message,
    };
  }

  const started = Date.now();
  try {
    const transport = createTransport(rawUrl, node.protocol as ProxyProtocol);
    const res = await transport.request({
      method: "HEAD",
      url: targetUrl(),
      headers: { "User-Agent": "hookrouter-health" },
      timeoutMs: 10_000,
    });
    transport.close();
    const latency = Date.now() - started;
    const status =
      res.status >= 400 && res.status < 600 ? "DEGRADED" : "HEALTHY";
    if (status === "HEALTHY") {
      await markOk(id, latency);
    } else {
      await markDegraded(id, latency, `HTTP ${res.status}`);
    }
    return {
      id,
      protocol: node.protocol as ProxyProtocol,
      safeUrl: node.urlEncrypted,
      status,
      latencyMs: latency,
    };
  } catch (e) {
    const errMsg = (e as Error).message.slice(0, 300);
    await markFail(id, node.consecutiveFailures, errMsg);
    return {
      id,
      protocol: node.protocol as ProxyProtocol,
      safeUrl: node.urlEncrypted,
      status: "DEAD",
      latencyMs: null,
      error: errMsg,
    };
  }
}

async function markOk(id: string, latency: number) {
  await prisma.proxyNode.update({
    where: { id },
    data: {
      status: "HEALTHY",
      latencyMs: latency,
      lastCheckedAt: new Date(),
      consecutiveFailures: 0,
      successCount: { increment: 1 },
      lastError: null,
    },
  });
  await proxyPool.refresh(true);
}

async function markDegraded(id: string, latency: number, errMsg: string) {
  await prisma.proxyNode.update({
    where: { id },
    data: {
      status: "DEGRADED",
      latencyMs: latency,
      lastCheckedAt: new Date(),
      consecutiveFailures: 0,
      lastError: errMsg.slice(0, 300),
    },
  });
  await proxyPool.refresh(true);
}

async function markFail(id: string, prevConsecutive: number, errMsg: string) {
  const consecutive = prevConsecutive + 1;
  const cooldown = consecutive >= 3 ? new Date(Date.now() + 60_000) : null;
  await prisma.proxyNode.update({
    where: { id },
    data: {
      status: cooldown ? "DEAD" : "DEGRADED",
      lastCheckedAt: new Date(),
      consecutiveFailures: consecutive,
      failCount: { increment: 1 },
      cooldownUntil: cooldown,
      lastError: errMsg.slice(0, 300),
    },
  });
  await proxyPool.refresh(true);
}

/** Probe semua proxy aktif (worker & admin test-now). */
export async function probeAllProxies(): Promise<ProxyHealthResult[]> {
  const nodes = await prisma.proxyNode.findMany({ where: { active: true } });
  const results: ProxyHealthResult[] = [];
  for (const n of nodes) {
    try {
      results.push(await probeProxy(n.id));
    } catch (e) {
      results.push({
        id: n.id,
        protocol: n.protocol as ProxyProtocol,
        safeUrl: "[error]",
        status: "DEAD",
        latencyMs: null,
        error: (e as Error).message,
      });
    }
  }
  return results;
}