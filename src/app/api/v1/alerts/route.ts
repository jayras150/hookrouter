import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    lowBalanceThreshold?: number;
    usagePercentThreshold?: number;
    alertEmailEnabled?: boolean;
    autoRecharge?: boolean;
  } | null;
  if (!body) return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (body.lowBalanceThreshold != null) {
    if (body.lowBalanceThreshold < 0) {
      return NextResponse.json({ error: "Threshold saldo tidak boleh negatif." }, { status: 400 });
    }
    patch.lowBalanceThreshold = body.lowBalanceThreshold;
  }
  if (body.usagePercentThreshold != null) {
    if (body.usagePercentThreshold < 1 || body.usagePercentThreshold > 100) {
      return NextResponse.json({ error: "Threshold penggunaan harus 1–100%." }, { status: 400 });
    }
    patch.usagePercentThreshold = Math.floor(body.usagePercentThreshold);
  }
  if (body.alertEmailEnabled != null) patch.alertEmailEnabled = Boolean(body.alertEmailEnabled);

  await prisma.alertSetting.upsert({
    where: { userId: user.userId },
    update: patch,
    create: {
      userId: user.userId,
      lowBalanceThreshold: (patch.lowBalanceThreshold as number) ?? 50000,
      usagePercentThreshold: (patch.usagePercentThreshold as number) ?? 80,
      alertEmailEnabled: (patch.alertEmailEnabled as boolean) ?? true,
    },
  });

  if (body.autoRecharge != null) {
    await prisma.user.update({
      where: { id: user.userId },
      data: { autoRecharge: Boolean(body.autoRecharge) },
    });
  }

  return NextResponse.json({ ok: true });
}