import { ProxyAgent, fetch as undiciFetch } from "undici";
import { parseProxyUrl, type ParsedProxyUrl } from "./parse-proxy";
import type {
  ProxyTransport,
  ProxyTransportRequestOptions,
  ProxyTransportResponse,
  ProxyTransportStreamResult,
} from "./interface";

/**
 * Transport untuk proxy HTTP/HTTPS via undici ProxyAgent.
 * ProxyAgent menangani CONNECT tunneling + auth secara native.
 */
export class UndiciHttpTransport implements ProxyTransport {
  private agent: ProxyAgent;
  readonly safeUrl: string;

  constructor(rawUrl: string) {
    const parsed: ParsedProxyUrl = parseProxyUrl(rawUrl);
    if (parsed.protocol !== "HTTP" && parsed.protocol !== "HTTPS") {
      throw new Error("UndiciHttpTransport hanya mendukung HTTP/HTTPS proxy");
    }
    this.safeUrl = parsed.safe;
    try {
      this.agent = new ProxyAgent({
        uri: rawUrl.trim(),
        requestTls: {},
        connect: { timeout: 15_000 },
      });
    } catch (e) {
      throw new Error(`Gagal membuat ProxyAgent: ${(e as Error).message}`);
    }
  }

  private fetchOpts(
    opts: ProxyTransportRequestOptions,
    timeoutMs: number
  ) {
    return {
      method: opts.method,
      headers: opts.headers,
      body: opts.body?.toString() as string | undefined,
      dispatcher: this.agent,
      signal: AbortSignal.timeout(timeoutMs),
    };
  }

  async request(opts: ProxyTransportRequestOptions): Promise<ProxyTransportResponse> {
    const res = await undiciFetch(opts.url, this.fetchOpts(opts, opts.timeoutMs ?? 60_000));
    const text = await res.text();
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => {
      headers[k] = v;
    });
    return {
      status: res.status,
      statusText: res.statusText,
      headers,
      bodyText: text,
      body: text,
    };
  }

  async stream(
    opts: ProxyTransportRequestOptions
  ): Promise<ProxyTransportStreamResult> {
    const res = await undiciFetch(opts.url, this.fetchOpts(opts, opts.timeoutMs ?? 300_000));

    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => {
      headers[k] = v;
    });

    // Konversi body undici (web ReadableStream) langsung — tidak perlu
    // membungkus ke IncomingMessage yang tidak kompatibel.
    const body = res.body as ReadableStream<Uint8Array> | null;
    if (!body) {
      const empty = new ReadableStream<Uint8Array>({
        start(c) {
          c.close();
        },
      });
      return {
        status: res.status,
        statusText: res.statusText,
        headers,
        body: empty,
        end: Promise.resolve(),
      };
    }

    const end = new Promise<void>((resolve) => {
      const reader = body.getReader();
      const pump = () => {
        reader.read().then(({ done }) => {
          if (done) resolve();
          else pump();
        });
      };
      pump();
    });

    return { status: res.status, statusText: res.statusText, headers, body, end };
  }

  close() {
    try {
      this.agent.close();
    } catch {
      /* ignore */
    }
  }
}