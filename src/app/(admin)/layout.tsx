import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/prisma";
import {
  Users,
  Boxes,
  KeyRound,
  Globe,
  BarChart3,
  ScrollText,
  LayoutDashboard,
} from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  if (!admin) redirect("/dashboard");

  const dbUser = await prisma.user.findUnique({ where: { id: admin.userId } });

  const navItems = [
    { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
    { href: "/admin/users", label: "User Management", icon: Users },
    { href: "/admin/models", label: "Model Masking", icon: Boxes },
    { href: "/admin/upstream-keys", label: "Upstream Keys", icon: KeyRound },
    { href: "/admin/proxies", label: "Proxy Pool", icon: Globe },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/admin/logs", label: "Request Logs", icon: ScrollText },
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