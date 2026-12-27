"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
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
import { Menu, X, LogOut, Settings, CreditCard, PanelRightClose, PanelRightOpen } from "lucide-react";
import { SignOutButton } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { formatIDR, getInitials } from "@/lib/utils";
import { InteractiveParticleBackground } from "@/components/magicui/interactive-particle-background";
import { DashboardActions, FloatingContact } from "./dashboard-actions";
import { AnimatedLogo } from "@/components/magicui/animated-logo";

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
  const [collapsed, setCollapsed] = React.useState(false);
  const pathname = usePathname();

  const items = navItems.map((i) => ({
    ...i,
    active: i.href === "/" ? pathname === "/" : pathname.startsWith(i.href),
  }));

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-background text-foreground">
      <InteractiveParticleBackground />
      {/* Desktop sidebar */}
      <aside className={cn(
        "hidden shrink-0 border-r border-border/60 backdrop-blur-xl lg:fixed lg:inset-y-0 lg:flex lg:flex-col",
        collapsed ? "w-20" : "w-64"
      )}>
        <div className={cn("flex h-16 items-center border-b border-border/60 px-4", collapsed ? "justify-end" : "justify-between gap-2")}>
          {!collapsed ? <AnimatedLogo className="h-10 w-36" /> : null}
          <button
            type="button"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none"
            onClick={(event) => {
              event.stopPropagation();
              setCollapsed((value) => !value);
            }}
            aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
            title={collapsed ? "Buka sidebar" : "Tutup sidebar"}
            style={{ position: "relative", zIndex: 20 }}
          >
            {collapsed ? <PanelRightOpen className="h-5 w-5" strokeWidth={2.25} /> : <PanelRightClose className="h-5 w-5" strokeWidth={2.25} />}
          </button>
        </div>
        <ScrollArea className={cn("relative z-20 flex-1 py-4", collapsed ? "px-2" : "px-3")}>
          <SidebarNav items={items} collapsed={collapsed} className="gap-1" />
        </ScrollArea>
        <div className={cn("border-t border-border/60 p-3", collapsed && "text-center") }>
          {!collapsed ? <p className="text-xs text-muted-foreground">Saldo</p> : null}
          <p className="text-sm font-semibold">
            {collapsed ? "•••" : balanceLabel ?? formatIDR(user.balance ?? 0)}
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
        <aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border/60 bg-card backdrop-blur-xl lg:hidden">
          <div className="flex h-20 items-center justify-between border-b border-border/60 px-4">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
              <AnimatedLogo className="h-10 w-36" />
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
      <div className={cn("flex min-w-0 flex-1 flex-col", collapsed ? "lg:pl-20" : "lg:pl-64")}>
        <header className="app-shell-header sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/60 bg-background/70 px-4 backdrop-blur-xl md:px-8">
          <Button
            plain
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
          >
            <PanelRightOpen className="h-5 w-5" strokeWidth={2.25} />
          </Button>

          <div className="app-shell-logo absolute left-1/2 z-10 flex h-11 w-44 -translate-x-1/2 items-center justify-center">
            <AnimatedLogo className="h-10 w-48" />
          </div>
          <div className="flex-1" />
          <DashboardActions />
          <ThemeToggle className="h-8 w-8" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button plain variant="ghost" className="relative h-9 w-9 rounded-full">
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

        <main className={cn("relative z-10 flex-1 px-4 py-6 md:px-8", className)}>
          {children}
        </main>
      </div>
      <FloatingContact />
    </div>
  );
}