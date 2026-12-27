import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/app-shell";
import type { SidebarNavItem } from "@/components/layout/sidebar";

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (!user) redirect("/sign-in");

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } });

  const navItems: SidebarNavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: "layout-dashboard" },
    { href: "/dashboard/api-keys", label: "API Keys", icon: "key-round" },
    { href: "/dashboard/models", label: "Katalog Model", icon: "boxes" },
    { href: "/dashboard/usage", label: "Usage & Logs", icon: "bar-chart-3" },
    { href: "/dashboard/billing", label: "Billing & Top-up", icon: "credit-card" },
    { href: "/dashboard/docs", label: "API Docs", icon: "book-open" },
    { href: "/dashboard/playground", label: "Playground", icon: "flask-conical" },
    { href: "/dashboard/settings", label: "Pengaturan", icon: "settings" },
    ...(user.role === "ADMIN"
      ? [{ href: "/admin", label: "Admin Console", icon: "shield-check" as const }]
      : []),
  ];

  return (
    <AppShell
      user={{
        name: dbUser?.name ?? user.name,
        email: dbUser?.email ?? user.email,
        imageUrl: dbUser?.imageUrl,
        balance: dbUser ? Number(dbUser.balance) : undefined,
        role: user.role,
      }}
      navItems={navItems}
      balanceLabel={
        dbUser
          ? new Intl.NumberFormat("id-ID", {
              style: "currency",
              currency: "IDR",
              maximumFractionDigits: 0,
            }).format(Number(dbUser.balance))
          : undefined
      }
    >
      {children}
    </AppShell>
  );
}