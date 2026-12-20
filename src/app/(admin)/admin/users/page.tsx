import { prisma } from "@/lib/prisma";
import { UsersTable, type AdminUserRow } from "@/components/admin/users-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { _count: { select: { apiKeys: true } } },
  });

  const rows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    balance: Number(u.balance),
    apiKeyCount: u._count.apiKeys,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">User Management</h1>
        <p className="text-muted-foreground">
          Kelola user, role, status suspend, dan saldo kredit.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Daftar User</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada user. User Clerk akan tersinkron otomatis via webhook.
            </p>
          ) : (
            <UsersTable users={rows} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}