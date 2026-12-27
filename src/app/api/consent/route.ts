import { NextResponse } from "next/server";
import { getConsent, normalizeConsent, saveConsent } from "@/lib/cookies";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ consent: await getConsent() }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const consent = normalizeConsent({
    preferences: body.preferences === true,
    analytics: body.analytics === true,
    marketing: body.marketing === true,
  });
  await saveConsent(consent);

  return NextResponse.json({ consent }, {
    headers: { "Cache-Control": "no-store" },
  });
}