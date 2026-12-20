import type { ProxyProtocol } from "../types";

/**
 * URL proxy yang diparse dengan kredensial yang dipisah.
 */
export interface ParsedProxyUrl {
  protocol: ProxyProtocol;
  host: string;
  port: number;
  username?: string;
  password?: string;
  /** URL aman tanpa kredensial (untuk log). */
  safe: string;
}

export function parseProxyUrl(raw: string): ParsedProxyUrl {
  const match = /^(https?|socks5h?):\/\/([^:/@]+)(?::([^@/]*))?@([^:/@]+):(\d+)$/.exec(
    raw.trim()
  );
  if (!match) {
    throw new Error(`Format proxy tidak valid: ${raw.slice(0, 60)}`);
  }
  const [, scheme, user, pass, host, portStr] = match;
  const port = Number(portStr);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Port proxy tidak valid: ${portStr}`);
  }
  const protocol =
    scheme === "http"
      ? "HTTP"
      : scheme === "https"
        ? "HTTPS"
        : scheme === "socks5"
          ? "SOCKS5"
          : "SOCKS5H";
  return {
    protocol,
    host,
    port,
    username: user || undefined,
    password: pass || undefined,
    safe: `${scheme}://${host}:${port}`,
  };
}

export function redactProxy(raw: string): string {
  try {
    return parseProxyUrl(raw).safe;
  } catch {
    return "[invalid-proxy]";
  }
}

export function assertUsablePort(port: number): void {
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Port tidak valid: ${port}`);
  }
}