import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/app-shell";
import {
  LayoutDashboard,
  KeyRound,
  Boxes,
  BarChart3,
  CreditCard,
  BookOpen,
  FlaskConical,
  Settings,
} from "lucide-react";

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (!user) redirect("/sign-in");

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } });

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/api-keys", label: "API Keys", icon: KeyRound },
    { href: "/dashboard/models", label: "Katalog Model", icon: Boxes },
    { href: "/dashboard/usage", label: "Usage & Logs", icon: BarChart3 },
    { href: "/dashboard/billing", label: "Billing & Top-up", icon: CreditCard },
    { href: "/dashboard/docs", label: "API Docs", icon: BookOpen },
    { href: "/dashboard/playground", label: "Playground", icon: FlaskConical },
    { href: "/dashboard/settings", label: "Pengaturan", icon: Settings },
  ];

  return (
    <AppShell
      user={{
        name: dbUser?.name ?? user.name,
        email: dbUser?.email ?? user.email,
        imageUrl: dbUser?.imageUrl,
        balance: dbUser ? Number(dbUser.balance) : undefined,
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