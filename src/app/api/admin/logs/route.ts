import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const take = 50;
  const skip = (page - 1) * take;
  const status = searchParams.get("status");
  const model = searchParams.get("model");
  const userId = searchParams.get("userId");

  const where = {
    ...(status ? { statusCode: Number(status) } : {}),
    ...(model ? { modelAlias: { slug: model } } : {}),
    ...(userId ? { userId } : {}),
  };

  const [logs, total] = await Promise.all([
    prisma.requestLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: {
        user: { select: { name: true, email: true } },
        modelAlias: { select: { slug: true } },
      },
    }),
    prisma.requestLog.count({ where }),
  ]);

  return NextResponse.json({
    logs: logs.map((l) => ({
      id: l.id,
      createdAt: l.createdAt,
      user: l.user?.name ?? l.user?.email ?? "—",
      model: l.modelAlias?.slug ?? l.endpoint,
      endpoint: l.endpoint,
      stream: l.stream,
      promptTokens: l.promptTokens,
      completionTokens: l.completionTokens,
      latencyMs: l.latencyMs,
      statusCode: l.statusCode,
      costIdr: Number(l.costIdr),
      errorCode: l.errorCode,
    })),
    total,
    page,
    take,
  });
}