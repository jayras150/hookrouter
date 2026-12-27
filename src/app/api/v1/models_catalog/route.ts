import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Katalog model publik (tidak perlu auth Clerk; hanya model aktif). */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const query = searchParams.get("q")?.trim().toLowerCase();

  const where: Record<string, unknown> = { active: true };
  if (category === "CHAT" || category === "VISION" || category === "EMBEDDING") {
    where.category = category;
  }
  if (query) {
    where.OR = [
      { slug: { contains: query } },
      { name: { contains: query } },
    ];
  }

  const models = await prisma.modelAlias.findMany({
    where,
    orderBy: { slug: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      category: true,
      contextWindow: true,
      maxOutputTokens: true,
      rpm: true,
      priceInput: true,
      priceOutput: true,
    },
  });

  return NextResponse.json({
    models: models.map((m) => ({
      ...m,
      priceInput: Number(m.priceInput),
      priceOutput: Number(m.priceOutput),
    })),
  }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
}