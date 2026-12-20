"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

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
  icon?: React.ComponentType<{ className?: string }>;
  active?: boolean;
}

export function SidebarNav({
  items,
  onNavigate,
  className,
}: {
  items: SidebarNavItem[];
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <div className={cn(sidebarVariants(), className)}>
      {items.map((item, idx) => (
        <React.Fragment key={item.href}>
          {item.href === "divider" ? (
            <Separator className="my-2" />
          ) : (
            <a
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                item.active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              )}
            >
              {item.icon ? <item.icon className="h-4 w-4 shrink-0" /> : null}
              <span className="truncate">{item.label}</span>
            </a>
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