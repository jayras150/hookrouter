import type { NextRequest } from "next/server";

/**
 * Helper untuk membaca IP client dari request.
 * IPv4-mapped IPv6 (`::ffff:1.2.3.4`) dinormalisasi ke `1.2.3.4`.
 * Mengembalikan null jika header tidak ada.
 */
export function getClientIp(req: NextRequest): string | null {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return normalizeIp(first);
  }
  const real = req.headers.get("x-real-ip");
  if (real) return normalizeIp(real);
  return null;
}

function normalizeIp(ip: string): string {
  if (ip.startsWith("::ffff:")) return ip.slice(7);
  return ip;
}