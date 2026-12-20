import http from "node:http";
import https from "node:https";
import { SocksProxyAgent } from "socks-proxy-agent";
import { parseProxyUrl, type ParsedProxyUrl } from "./parse-proxy";
import type {
  ProxyTransport,
  ProxyTransportRequestOptions,
  ProxyTransportResponse,
  ProxyTransportStreamResult,
} from "./interface";
import { headersToRecord, nodeStreamToWeb } from "./interface";

/**
 * Transport untuk proxy SOCKS5 / SOCKS5h via socks-proxy-agent.
 * - SOCKS5: DNS di-resolve lokal, koneksi melalui proxy.
 * - SOCKS5H: DNS di-resolve oleh proxy (remote DNS), target hostname
 *   dikirim ke proxy apa adanya — tidak ada lookup lokal.
 */
export class SocksTransport implements ProxyTransport {
  private agent: SocksProxyAgent;
  private parsed: ParsedProxyUrl;
  readonly safeUrl: string;

  constructor(rawUrl: string) {
    this.parsed = parseProxyUrl(rawUrl);
    if (this.parsed.protocol !== "SOCKS5" && this.parsed.protocol !== "SOCKS5H") {
      throw new Error("SocksTransport hanya mendukung SOCKS5/SOCKS5h proxy");
    }
    this.safeUrl = this.parsed.safe;
    // socks-proxy-agent: untuk socks5h gunakan hostname target apa adanya (remote DNS).
    // Untuk socks5, agent tetap menerima hostname; Node akan resolve via dns.lookup
    // Karena kita memakai http(s).request dengan URL penuh, hostname diteruskan.
    try {
      this.agent = new SocksProxyAgent(rawUrl.trim(), {
        keepAlive: true,
        timeout: 15_000,
      });
    } catch (e) {
      throw new Error(`Gagal membuat SocksProxyAgent: ${(e as Error).message}`);
    }
  }

  private async rawRequest(
    opts: ProxyTransportRequestOptions
  ): Promise<{ res: import("node:http").IncomingMessage; body: Buffer }> {
    const url = new URL(opts.url);
    const mod = url.protocol === "https:" ? https : http;

    return new Promise((resolve, reject) => {
      let settled = false;
      const chunks: Buffer[] = [];
      const req = mod.request(
        url,
        {
          method: opts.method,
          headers: opts.headers,
          agent: this.agent,
          timeout: opts.timeoutMs ?? 60_000,
        },
        (res) => {
          res.on("data", (c) => chunks.push(Buffer.from(c)));
          res.on("end", () => {
            if (settled) return;
            settled = true;
            resolve({ res, body: Buffer.concat(chunks) });
          });
          res.on("error", (err) => {
            if (settled) return;
            settled = true;
            reject(err);
          });
        }
      );
      req.on("timeout", () => {
        req.destroy(new Error("Request timed out"));
      });
      req.on("error", (err) => {
        if (settled) return;
        settled = true;
        reject(err);
      });
      if (opts.body) req.write(opts.body as Buffer | string);
      req.end();
    });
  }

  async request(opts: ProxyTransportRequestOptions): Promise<ProxyTransportResponse> {
    const { res, body } = await this.rawRequest(opts);
    return {
      status: res.statusCode ?? 0,
      statusText: res.statusMessage ?? "",
      headers: headersToRecord(res.headers),
      body,
      bodyText: body.toString("utf8"),
    };
  }

  async stream(
    opts: ProxyTransportRequestOptions
    ): Promise<ProxyTransportStreamResult> {
    const url = new URL(opts.url);
    const mod = url.protocol === "https:" ? https : http;
    const response = await new Promise<import("node:http").IncomingMessage>(
      (resolve, reject) => {
        const req = mod.request(
          url,
          {
            method: opts.method,
            headers: opts.headers,
            agent: this.agent,
            timeout: opts.timeoutMs ?? 300_000,
          },
          resolve
        );
        req.on("timeout", () => req.destroy(new Error("Request timed out")));
        req.on("error", reject);
        if (opts.body) req.write(opts.body as Buffer | string);
        req.end();
      }
    );

      const body = nodeStreamToWeb(response);
      response.resume(); // biarkan stream web membaca
    const end = new Promise<void>((resolve) => response.on("end", resolve));

      return {
        status: response.statusCode ?? 0,
        statusText: response.statusMessage ?? "",
        headers: headersToRecord(response.headers),
        body,
        end,
      };
  }

  close() {
    try {
      this.agent.destroy();
    } catch {
      /* ignore */
    }
  }
}