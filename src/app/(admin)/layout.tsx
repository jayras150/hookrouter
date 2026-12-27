import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/prisma";
import type { SidebarNavItem } from "@/components/layout/sidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  if (!admin) redirect("/dashboard");

  const dbUser = await prisma.user.findUnique({ where: { id: admin.userId } });

  const navItems: SidebarNavItem[] = [
    { href: "/admin", label: "Ringkasan", icon: "layout-dashboard" },
    { href: "/admin/users", label: "User Management", icon: "users" },
    { href: "/admin/models", label: "Katalog Model", icon: "boxes" },
    { href: "/admin/upstream-keys", label: "Upstream Keys", icon: "key-round" },
    { href: "/admin/proxies", label: "Proxy Pool", icon: "globe" },
    { href: "/admin/analytics", label: "Analytics", icon: "bar-chart-3" },
    { href: "/admin/logs", label: "Request Logs", icon: "scroll-text" },
    { href: "/admin/credit-plans", label: "Credit Plans", icon: "credit-card" },
  ];

  return (
    <AppShell
      user={{
        name: dbUser?.name ?? admin.name,
        email: dbUser?.email ?? admin.email,
        imageUrl: dbUser?.imageUrl,
        role: "ADMIN",
      }}
      navItems={navItems}
    >
      {children}
    </AppShell>
  );
}