"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  BarChart3,
  BookOpen,
  Boxes,
  CreditCard,
  FlaskConical,
  Globe,
  KeyRound,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

const sidebarVariants = cva("flex flex-col gap-1", {
  variants: {
    variant: {
      default: "",
      compact: "",
    },
  },
  defaultVariants: { variant: "default" },
});

export interface SidebarNavItem {
  href: string;
  label: string;
  icon?: SidebarIconName;
  active?: boolean;
}

export type SidebarIconName =
  | "bar-chart-3"
  | "book-open"
  | "boxes"
  | "credit-card"
  | "flask-conical"
  | "globe"
  | "key-round"
  | "layout-dashboard"
  | "scroll-text"
  | "shield-check"
  | "settings"
  | "users";

const sidebarIcons: Record<SidebarIconName, LucideIcon> = {
  "bar-chart-3": BarChart3,
  "book-open": BookOpen,
  boxes: Boxes,
  "credit-card": CreditCard,
  "flask-conical": FlaskConical,
  globe: Globe,
  "key-round": KeyRound,
  "layout-dashboard": LayoutDashboard,
  "scroll-text": ScrollText,
  "shield-check": ShieldCheck,
  settings: Settings,
  users: Users,
};

export function SidebarNav({
  items,
  onNavigate,
  collapsed = false,
  className,
}: {
  items: SidebarNavItem[];
  onNavigate?: () => void;
  collapsed?: boolean;
  className?: string;
}) {
  return (
    <div className={cn(sidebarVariants(), className)}>
      {items.map((item, idx) => (
        <React.Fragment key={item.href}>
          {item.href === "divider" ? (
            <Separator className="my-2" />
          ) : (
            <Link
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                item.active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              )}
            >
              {item.icon ? (() => {
                const Icon = sidebarIcons[item.icon];
                return <Icon className="h-4 w-4 shrink-0" />;
              })() : null}
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </Link>
          )}
          {idx === items.length - 1 ? null : null}
        </React.Fragment>
      ))}
    </div>
  );
}

export function SidebarSection({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      {title ? (
        <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export { ScrollArea, sidebarVariants };