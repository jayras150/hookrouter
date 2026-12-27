import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function POST(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { apiKey?: string } | null;
  if (!body?.apiKey?.trim()) return NextResponse.json({ error: "API key wajib diisi" }, { status: 400 });
  const configuredBase = (process.env.UPSTREAM_SOLAR_BASE_URL ?? "https://api.upstage.ai/v1/solar").replace(/\/+$/, "");
  const root = configuredBase.replace(/\/v1\/solar\/?$/, "");
  const urls = [`${root}/v1/models`, `${configuredBase}/models`];
  let response: Response | null = null;
  for (const url of urls) {
    const candidate = await fetch(url, { headers: { Authorization: `Bearer ${body.apiKey.trim()}`, Accept: "application/json" }, cache: "no-store" });
    response = candidate;
    if (candidate.ok) break;
  }
  if (!response || !response.ok) return NextResponse.json({ error: `API Upstage menolak key (${response?.status ?? 502}). Pastikan API key valid dan endpoint models tersedia.` }, { status: 502 });
  const data = await response.json() as { data?: Array<{ id?: string }> };
  return NextResponse.json({ models: (data.data ?? []).map((model) => model.id).filter((id): id is string => Boolean(id)) });
}