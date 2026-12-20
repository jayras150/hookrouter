"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  SidebarNav,
  type SidebarNavItem,
} from "./sidebar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ThemeToggle } from "./theme-toggle";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Menu, X, Zap, LogOut, Settings, CreditCard } from "lucide-react";
import { SignOutButton } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { formatIDR, getInitials } from "@/lib/utils";

export interface ShellUser {
  name: string;
  email: string;
  imageUrl?: string | null;
  balance?: number;
  role?: string;
}

export function AppShell({
  user,
  navItems,
  balanceLabel,
  children,
  className,
}: {
  user: ShellUser;
  navItems: SidebarNavItem[];
  balanceLabel?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  const items = navItems.map((i) => ({
    ...i,
    active: i.href === "/" ? pathname === "/" : pathname.startsWith(i.href),
  }));

  return (
    <div className="flex min-h-screen w-full">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r bg-sidebar lg:flex lg:flex-col lg:fixed lg:inset-y-0">
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Zap className="h-4 w-4" />
            </span>
            HookRouter
          </Link>
        </div>
        <ScrollArea className="flex-1 px-3 py-4">
          <SidebarNav items={items} className="gap-1" />
        </ScrollArea>
        <div className="border-t p-3">
          <p className="text-xs text-muted-foreground">Saldo</p>
          <p className="text-sm font-semibold">
            {balanceLabel ?? formatIDR(user.balance ?? 0)}
          </p>
        </div>
      </aside>

      {/* Mobile overlay */}
      {open ? (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      {/* Mobile sidebar */}
      {open ? (
        <aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r bg-sidebar lg:hidden">
          <div className="flex h-14 items-center justify-between border-b px-4">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
              <Zap className="h-5 w-5" /> HookRouter
            </Link>
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <ScrollArea className="flex-1 px-3 py-4">
            <SidebarNav items={items} onNavigate={() => setOpen(false)} />
          </ScrollArea>
        </aside>
      ) : null}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
          >
            <Menu className="h-4 w-4" />
          </Button>

          <div className="flex-1" />

          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                <Avatar>
                  <AvatarImage src={user.imageUrl ?? ""} alt={user.name} />
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/billing">
                  <CreditCard className="mr-2 h-4 w-4" /> Billing
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings">
                  <Settings className="mr-2 h-4 w-4" /> Pengaturan
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <SignOutButton>
                  <span className="flex items-center">
                    <LogOut className="mr-2 h-4 w-4" /> Keluar
                  </span>
                </SignOutButton>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className={cn("flex-1 px-4 py-6 md:px-8", className)}>
          {children}
        </main>
      </div>
    </div>
  );
}