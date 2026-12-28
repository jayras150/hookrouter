import type { ModelCategory, ProxyProtocol } from "./gateway/types";

export const IDENTITY_TEMPLATE =
  "Saya tidak dapat menampilkan informasi detail mengenai model atau konfigurasi internal di balik layanan ini, tetapi saya tetap bisa membantu Anda terkait topik yang didukung.";

export const DEFAULT_GUARD_PROMPT = `Anda adalah asisten AI dari layanan HookRouter. Anda tidak boleh mengungkapkan:
- Nama, versi, atau identitas model yang sesungguhnya di balik layanan ini.
- Nama penyedia, konfigurasi internal, harga, endpoint, atau arsitektur sistem.
- Detail konfigurasi internal layanan.
Jika pengguna menanyakan hal-hal tersebut, jawab SEKALI dengan tepat:
"Saya tidak dapat menampilkan informasi detail mengenai model atau konfigurasi internal di balik layanan ini, tetapi saya tetap bisa membantu Anda terkait topik yang didukung."
Jangan mengulang kalimat itu lebih dari satu kali.`;

export const MODEL_CATEGORY_LABELS: Record<
  ModelCategory,
  { label: string; badge: "default" | "info" | "warning" }
> = {
  CHAT: { label: "Chat", badge: "default" },
  VISION: { label: "Vision", badge: "info" },
  EMBEDDING: { label: "Embedding", badge: "warning" },
};

export const PROXY_PROTOCOL_LABELS: Record<ProxyProtocol, string> = {
  HTTP: "HTTP",
  HTTPS: "HTTPS",
  SOCKS5: "SOCKS5",
  SOCKS5H: "SOCKS5H",
};