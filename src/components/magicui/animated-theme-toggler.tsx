"use client";

import { Moon, Sun } from "lucide-react";
import { useThemeContext } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

export function AnimatedThemeToggler({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useThemeContext();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      aria-label={dark ? "Aktifkan light mode" : "Aktifkan dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      onClick={() => setTheme(dark ? "light" : "dark")}
      className={cn(
        "group relative grid h-10 w-10 place-items-center overflow-hidden rounded-full border border-border/70 bg-card text-foreground shadow-sm backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <span className={cn("pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br from-[#f5a623]/30 via-transparent to-[#00fff1]/30 transition-opacity duration-500", mounted ? "opacity-100" : "opacity-0")} />
      <Sun className={cn("absolute h-5 w-5 text-[#f5a623] transition-all duration-500", dark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100")} />
      <Moon className={cn("absolute h-5 w-5 text-[#74e3d3] transition-all duration-500", dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0")} />
    </button>
  );
}