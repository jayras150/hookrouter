"use client";

import { cn } from "@/lib/utils";

export function OrbitingCircles({
  children,
  className,
  radius = 160,
  speed = 1,
  iconSize = 40,
  reverse = false,
}: {
  children: React.ReactNode;
  className?: string;
  radius?: number;
  speed?: number;
  iconSize?: number;
  reverse?: boolean;
}) {
  const items = Array.isArray(children) ? children : [children];
  return <div className={cn("absolute left-1/2 top-1/2 z-30 size-0", className)}><div className="absolute left-0 top-0 size-0" style={{ animation: `orbiting-ring ${20 / speed}s linear infinite ${reverse ? "reverse" : "normal"}` }}>{items.map((child, index) => { const angle = (360 / items.length) * index; return <div key={index} className="absolute left-0 top-0" style={{ width: iconSize, height: iconSize, marginLeft: -iconSize / 2, marginTop: -iconSize / 2, transform: `rotate(${angle}deg) translateX(${radius}px)` }}><div className="flex size-full items-center justify-center rounded-full border border-white/30 bg-background p-2 shadow-[0_0_18px_rgba(255,255,255,0.2)]" style={{ transform: `rotate(${-angle}deg)` }}>{child}</div></div>; })}</div></div>;
}