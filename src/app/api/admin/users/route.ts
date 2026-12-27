import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

export interface AdminUser {
  id: string;
  clerkId: string;
  email: string;
  name: string;
  role: "ADMIN" | "USER";
  status: "ACTIVE" | "SUSPENDED";
  balance: number;
  apiKeyCount: number;
  createdAt: string;
  rpmLimit: number | null;
  tpmLimit: number | null;
}

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const role = searchParams.get("role");
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const take = 20;
  const skip = (page - 1) * take;

  const where: Record<string, unknown> = {
    ...(query
      ? { OR: [{ name: { contains: query } }, { email: { contains: query } }] }
      : {}),
    ...(role === "ADMIN" || role === "USER" ? { role } : {}),
  };
    const whereInput = where;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
        where: whereInput as Prisma.UserWhereInput,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { _count: { select: { apiKeys: true } } },
    }),
      prisma.user.count({ where: whereInput as Prisma.UserWhereInput }),
  ]);

  const list: AdminUser[] = users.map((u) => ({
    id: u.id,
    clerkId: u.clerkId,
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    balance: Number(u.balance),
    apiKeyCount: u._count.apiKeys,
    createdAt: u.createdAt.toISOString(),
    rpmLimit: u.rpmLimit,
    tpmLimit: u.tpmLimit,
  }));

  return NextResponse.json({ users: list, total, page, take });
}