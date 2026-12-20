"use client";

import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

export function ShimmerButton({
  className,
  shimmerColor = "#ffffff",
  shimmerSize = "0.05em",
  borderRadius = "100px",
  shimmerDuration = "3s",
  background = "rgba(0, 0, 0, 1)",
  children,
}: {
  className?: string;
  shimmerColor?: string;
  shimmerSize?: string;
  borderRadius?: string;
  shimmerDuration?: string;
  background?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      style={
        {
          "--shimmer-color": shimmerColor,
          "--radius": borderRadius,
          "--shimmer-size": shimmerSize,
          "--shimmer-duration": shimmerDuration,
          "--background": background,
        } as CSSProperties
      }
      className={cn(
        "group relative z-0 overflow-hidden whitespace-nowrap px-6 py-3 text-white [border-radius:var(--radius)]",
        "transform-gpu transition-transform duration-300 will-change-transform hover:scale-[1.02] active:scale-[0.98]",
        className
      )}
    >
      <div className="absolute inset-0 [border-radius:var(--radius)] opacity-[0.03] [background:var(--background)]" />
      <div
        className="absolute inset-0 [border-radius:var(--radius)]"
        style={{
          background:
            "linear-gradient(to bottom right, rgba(255,255,255,0.15), rgba(255,255,255,0))",
        }}
      />
      <div
        className="absolute inset-0 [border-radius:var(--radius)] overflow-hidden"
        style={{
          background:
            "conic-gradient(from 180deg at 50% 50%, var(--shimmer-color) 0deg, rgba(255,255,255,0) 60deg, rgba(255,255,255,0) 180deg, rgba(255,255,255,0) 300deg)",
          animation: `shimmer var(--shimmer-duration) infinite linear`,
        }}
      />
      <span className="relative z-10 flex items-center gap-2">{children}</span>
      <style jsx>{`
        @keyframes shimmer {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </button>
  );
}