import { prisma } from "@/lib/prisma";
import { hashApiKey } from "@/lib/crypto";

export interface AuthenticatedClient {
  userId: string;
  apiKeyId: string;
  name: string;
}

/**
 * Autentikasi API key client (format `Bearer sk-hr-...` atau header `x-api-key`).
 * Memeriksa: hash cocok, tidak revoked, belum expired, IP whitelist.
 */
export async function authenticateApiKey(
  headerValue: string | null,
  clientIp: string | null
): Promise<AuthenticatedClient | null> {
  if (!headerValue) return null;

  const token = headerValue.startsWith("Bearer ")
    ? headerValue.slice("Bearer ".length).trim()
    : headerValue.trim();
  if (!token.startsWith("sk-hr-")) return null;

  const keyHash = hashApiKey(token);
  const apiKey = await prisma.apiKey.findUnique({
    where: { keyHash },
    include: { user: true },
  });

  if (!apiKey) return null;
  if (apiKey.revokedAt) return null;
  if (apiKey.expiresAt && apiKey.expiresAt < new Date()) return null;
  if (apiKey.user.status !== "ACTIVE") return null;

  const ipWhitelist = Array.isArray(apiKey.ipWhitelist)
    ? (apiKey.ipWhitelist as string[])
    : [];
  if (ipWhitelist.length > 0 && clientIp) {
    if (!ipWhitelist.includes(clientIp)) return null;
  }

  // Update lastUsedAt best-effort (fire & forget).
  prisma.apiKey
    .update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })
    .catch(() => {});

  return {
    userId: apiKey.userId,
    apiKeyId: apiKey.id,
    name: apiKey.name,
  };
}