"use client";

import { AnimatedThemeToggler } from "@/components/magicui/animated-theme-toggler";

export function ThemeToggle({ className }: { className?: string }) {
  return <AnimatedThemeToggler className={className} />;
}