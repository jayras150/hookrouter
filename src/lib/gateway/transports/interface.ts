import type { IncomingMessage } from "node:http";

export interface ProxyTransportRequestOptions {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string | Buffer | null;
  timeoutMs?: number;
}

export interface ProxyTransportResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body?: string | Buffer;
  bodyText: string;
}

export interface ProxyTransportStreamResult {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  /** Body sebagai web ReadableStream (kompatibel undici & node). */
  body: ReadableStream<Uint8Array>;
  /** Promise yang resolve saat stream selesai. */
  end: Promise<void>;
}

export interface ProxyTransport {
  /** Kirim request penuh; kembalikan seluruh body. */
  request(opts: ProxyTransportRequestOptions): Promise<ProxyTransportResponse>;
  /** Kirim request dan kembalikan web ReadableStream untuk streaming (SSE). */
  stream(opts: ProxyTransportRequestOptions): Promise<ProxyTransportStreamResult>;
  /** Tutup resource (agent/pool) milik transport. */
  close(): void;
}

export function headersToRecord(
  headers: IncomingMessage["headers"]
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    if (typeof v === "string") out[k] = v;
    else if (Array.isArray(v)) out[k] = v.join(", ");
  }
  return out;
}

/** Konversi Node Readable ke web ReadableStream<Uint8Array>. */
export function nodeStreamToWeb(
  stream: import("node:stream").Readable
): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      stream.on("data", (chunk: Buffer | string) => {
        controller.enqueue(
          typeof chunk === "string" ? Buffer.from(chunk) : chunk
        );
      });
      stream.on("end", () => controller.close());
      stream.on("error", (err) => controller.error(err));
    },
    cancel() {
      stream.destroy();
    },
  });
}