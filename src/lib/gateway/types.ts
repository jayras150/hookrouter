export type ModelCategory = "CHAT" | "VISION" | "EMBEDDING";
export type ProxyProtocol = "HTTP" | "HTTPS" | "SOCKS5" | "SOCKS5H";
export type ProxyStatus = "UNKNOWN" | "HEALTHY" | "DEGRADED" | "DEAD";
export type UpstreamProvider = "SOLAR_MINI_4" | "SOLAR_PRO_4";

export interface GatewayErrorShape {
  code: string;
  message: string;
  status: number;
}

export class GatewayError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "GatewayError";
    this.code = code;
    this.status = status;
  }

  toJSON(): GatewayErrorShape {
    return { code: this.code, message: this.message, status: this.status };
  }
}

export interface RateLimiterResult {
  limited: boolean;
  retryAfterSeconds?: number;
}

export interface TokenBucketRateLimiter {
  consume(key: string, tokens: number, capacity: number, refillPerSec: number): RateLimiterResult;
}