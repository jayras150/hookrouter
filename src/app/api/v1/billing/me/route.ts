import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clerkUser = await currentUser().catch(() => null);
  if (clerkUser?.publicMetadata?.role) {
    await prisma.user
      .update({
        where: { id: user.userId },
        data: {
          role: clerkUser.publicMetadata.role === "ADMIN" ? "ADMIN" : "USER",
        },
      })
      .catch(() => {});
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    include: { alertSetting: true },
  });
  if (!dbUser) {
    return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      id: dbUser.id,
      clerkId: dbUser.clerkId,
      email: dbUser.email,
      name: dbUser.name,
      imageUrl: dbUser.imageUrl,
      role: dbUser.role,
      status: dbUser.status,
      balance: Number(dbUser.balance),
      autoRecharge: dbUser.autoRecharge,
      alertSetting: dbUser.alertSetting
        ? {
            lowBalanceThreshold: Number(dbUser.alertSetting.lowBalanceThreshold),
            usagePercentThreshold: dbUser.alertSetting.usagePercentThreshold,
            alertEmailEnabled: dbUser.alertSetting.alertEmailEnabled,
          }
        : null,
    },
  });
}