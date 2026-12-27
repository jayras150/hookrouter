import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const body = (await request.json()) as Partial<{
    name: string;
    role: "ADMIN" | "USER";
    status: "ACTIVE" | "SUSPENDED";
    balanceAdjust: number;
    rpmLimit: number | null;
    tpmLimit: number | null;
  }>;

  if (typeof body.balanceAdjust === "number" && body.balanceAdjust !== 0) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });

    await prisma.$transaction([
      prisma.user.update({
        where: { id },
        data: { balance: { increment: body.balanceAdjust } },
      }),
      prisma.transaction.create({
        data: {
          userId: id,
          type: "ADJUST",
          amount: body.balanceAdjust,
          status: "SUCCESS",
          metadata: { by: admin.email },
        },
      }),
    ]);
  }

  const user = await prisma.user.update({
    where: { id },
    data: {
      ...(body.name ? { name: body.name } : {}),
      ...(body.role ? { role: body.role } : {}),
      ...(body.status ? { status: body.status } : {}),
      ...(body.rpmLimit !== undefined ? { rpmLimit: body.rpmLimit == null ? null : Math.max(1, Math.floor(body.rpmLimit)) } : {}),
      ...(body.tpmLimit !== undefined ? { tpmLimit: body.tpmLimit == null ? null : Math.max(1, Math.floor(body.tpmLimit)) } : {}),
    },
  });

  return NextResponse.json({ user });
}