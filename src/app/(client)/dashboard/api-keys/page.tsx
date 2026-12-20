import { prisma } from "@/lib/prisma";
import { ApiKeysTable, type ApiKeyRow } from "@/components/client/api-keys-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ApiKeysPage() {
  const user = await requireUser();
  if (!user) redirect("/sign-in");

  const apiKeys = await prisma.apiKey.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: "desc" },
  });

  const rows: ApiKeyRow[] = apiKeys.map((k) => ({
    id: k.id,
    name: k.name,
    keyPrefix: k.keyPrefix,
    createdAt: k.createdAt.toISOString(),
    expiresAt: k.expiresAt ? k.expiresAt.toISOString() : null,
    lastUsedAt: k.lastUsedAt ? k.lastUsedAt.toISOString() : null,
    budgetLimit: k.budgetLimit == null ? null : Number(k.budgetLimit),
    budgetUsed: Number(k.budgetUsed),
    revoked: k.revokedAt != null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">API Keys</h1>
        <p className="text-muted-foreground">
          Kelola key untuk mengakses gateway. Key hanya ditampilkan penuh satu
          kali saat dibuat.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Keys Anda</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">
                Anda belum punya API key. Buat key pertama untuk mulai memakai
                layanan.
              </p>
            </div>
          ) : (
            <ApiKeysTable keys={rows} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}