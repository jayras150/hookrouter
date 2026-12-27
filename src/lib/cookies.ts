import { cookies } from "next/headers";

export const CONSENT_COOKIE = "hookrouter_consent";
export const PREFERENCES_COOKIE = "hookrouter_preferences";
export const ANALYTICS_COOKIE = "hookrouter_analytics";
export const MARKETING_COOKIE = "hookrouter_marketing";

export const CONSENT_VERSION = 1;
export const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export type ConsentPreferences = {
  version: number;
  preferences: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
};

export function getCookieOptions(options: {
  httpOnly?: boolean;
  maxAge?: number;
} = {}) {
  return {
    httpOnly: options.httpOnly ?? false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: options.maxAge ?? ONE_YEAR_SECONDS,
  };
}

export async function readServerCookie(name: string) {
  return (await cookies()).get(name)?.value ?? null;
}

export async function writeServerCookie(
  name: string,
  value: string,
  options: Parameters<Awaited<ReturnType<typeof cookies>>["set"]>[2] = getCookieOptions()
) {
  (await cookies()).set(name, value, options);
}

export async function deleteServerCookie(name: string) {
  (await cookies()).delete(name);
}

export async function getConsent(): Promise<ConsentPreferences | null> {
  const value = await readServerCookie(CONSENT_COOKIE);
  if (!value) return null;

  try {
    const parsed = JSON.parse(value) as Partial<ConsentPreferences>;
    if (
      parsed.version !== CONSENT_VERSION ||
      typeof parsed.preferences !== "boolean" ||
      typeof parsed.analytics !== "boolean" ||
      typeof parsed.marketing !== "boolean"
    ) return null;

    return {
      version: CONSENT_VERSION,
      preferences: parsed.preferences,
      analytics: parsed.analytics,
      marketing: parsed.marketing,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    };
  } catch {
    return null;
  }
}

export function normalizeConsent(input: Partial<ConsentPreferences>): ConsentPreferences {
  return {
    version: CONSENT_VERSION,
    preferences: input.preferences === true,
    analytics: input.analytics === true,
    marketing: input.marketing === true,
    updatedAt: new Date().toISOString(),
  };
}

export async function saveConsent(consent: ConsentPreferences) {
  await writeServerCookie(CONSENT_COOKIE, JSON.stringify(consent));

  if (consent.preferences) {
    await writeServerCookie(PREFERENCES_COOKIE, "enabled");
  } else {
    await deleteServerCookie(PREFERENCES_COOKIE);
  }

  if (consent.analytics) {
    await writeServerCookie(ANALYTICS_COOKIE, "enabled");
  } else {
    await deleteServerCookie(ANALYTICS_COOKIE);
  }

  if (consent.marketing) {
    await writeServerCookie(MARKETING_COOKIE, "enabled");
  } else {
    await deleteServerCookie(MARKETING_COOKIE);
  }
}