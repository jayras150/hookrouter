"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export function VideoText({
  children,
  src,
  className,
}: {
  children: React.ReactNode;
  src: string;
  className?: string;
}) {
  return (
    <Link href="/dashboard" className={cn("relative block overflow-hidden leading-none", className)} aria-label="HookRouter dashboard">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 480 90" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        <defs>
          <mask id="hookrouter-video-text-mask">
            <rect width="480" height="90" fill="black" />
            <text x="240" y="68" textAnchor="middle" fill="white" fontSize="64" fontWeight="900" fontFamily="Inter, system-ui, sans-serif" letterSpacing="-4">{children}</text>
          </mask>
        </defs>
        <foreignObject width="480" height="90" mask="url(#hookrouter-video-text-mask)">
          <video className="h-full w-full object-cover" src={src} autoPlay muted loop playsInline />
        </foreignObject>
      </svg>
      <span className="pointer-events-none relative z-10 block text-center text-4xl font-black tracking-[-0.08em] text-transparent opacity-0">{children}</span>
    </Link>
  );
}