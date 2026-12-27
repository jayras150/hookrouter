import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export type Role = "ADMIN" | "USER";

export interface SessionUser {
  userId: string;
  clerkId: string;
  email: string;
  name: string;
  role: Role;
  status: "ACTIVE" | "SUSPENDED";
}

/**
 * Ambil user aktif dari Clerk + pastikan tersinkron di DB (upsert).
 * Dijalankan di route handler / server component.
 */
export async function requireUser(): Promise<SessionUser | null> {
  const clerk = await auth();
  const clerkId = clerk.userId;
  if (!clerkId) return null;

  const clerkUser = await currentUser().catch(() => null);

  const email = clerkUser?.emailAddresses[0]?.emailAddress ?? `${clerkId}@clerk.local`;
  const name = clerkUser?.fullName ?? clerkUser?.username ?? "Pengguna";
  const imageUrl = clerkUser?.imageUrl ?? null;
  const existingByClerk = await prisma.user.findUnique({ where: { clerkId } });
  const existingByEmail = await prisma.user.findUnique({ where: { email } });
  const dbUser = existingByClerk
    ? await prisma.user.update({ where: { id: existingByClerk.id }, data: { email, name, imageUrl } })
    : existingByEmail
      ? await prisma.user.update({ where: { id: existingByEmail.id }, data: { clerkId, name, imageUrl } })
      : await prisma.user.create({ data: { clerkId, email, name, imageUrl, alertSetting: { create: {} } } });

  const role = (dbUser.role as Role) ?? "USER";
  return {
    userId: dbUser.id,
    clerkId,
    email: dbUser.email,
    name: dbUser.name,
    role,
    status: dbUser.status as "ACTIVE" | "SUSPENDED",
  };
}

export async function requireRole(
  role: Role
): Promise<SessionUser | null> {
  const user = await requireUser();
  if (!user || user.role !== role) return null;
  return user;
}

export async function requireAdmin(): Promise<SessionUser | null> {
  return requireRole("ADMIN");
}