import type { ProxyTransport, ProxyTransportRequestOptions } from "./transports/interface";
import { createTransport } from "./transports";
import { proxyPool } from "./proxy-pool";
import { GatewayError } from "./types";
import type { ProxyProtocol } from "./types";

/** Pemilihan proxy + transport dilakukan per request (fail-closed). */
export async function withProxyPipe<T>(
  fn: (transport: ProxyTransport) => Promise<T>
): Promise<T> {
  const prox = await proxyPool.pick();
  const transport = createTransport(prox.url, prox.protocol);
  try {
    return await fn(transport);
  } finally {
    transport.close();
  }
}

export { createTransport };

export type { ProxyTransport, ProxyTransportRequestOptions };
export { GatewayError };
export type { ProxyProtocol };