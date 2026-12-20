import type { ProxyProtocol, ProxyStatus } from "../types";
import type { ProxyTransport } from "./interface";
import { UndiciHttpTransport } from "./undici-http";
import { SocksTransport } from "./socks";

/**
 * Factory: bangun transport yang tepat untuk setiap jenis proxy.
 */
export function createTransport(rawUrl: string, protocol: ProxyProtocol): ProxyTransport {
  if (protocol === "HTTP" || protocol === "HTTPS") {
    return new UndiciHttpTransport(rawUrl);
  }
  if (protocol === "SOCKS5" || protocol === "SOCKS5H") {
    return new SocksTransport(rawUrl);
  }
  throw new Error(`Protokol proxy tidak didukung: ${protocol}`);
}

export { UndiciHttpTransport, SocksTransport };
export type { ProxyTransport, ProxyStatus };