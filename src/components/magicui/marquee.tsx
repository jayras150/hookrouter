"use client";

import { cn } from "@/lib/utils";
import type { CSSProperties, ReactNode } from "react";

export function Marquee({
  className,
  pauseOnHover = true,
  reverse = false,
  children,
}: {
  className?: string;
  pauseOnHover?: boolean;
  reverse?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "group flex w-full overflow-hidden [--duration:40s] [--gap:1rem] [gap:var(--gap)]",
        className
      )}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden={i !== 0}
          className={cn(
            "flex shrink-0 justify-around [gap:var(--gap)]",
            "animate-marquee group-hover:[animation-play-state:var(--pause-on-hover)]",
            reverse && "marquee-reverse"
          )}
          style={
            { "--pause-on-hover": pauseOnHover ? "paused" : "running" } as CSSProperties
          }
        >
          {children}
        </div>
      ))}
    </div>
  );
}