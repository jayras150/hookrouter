"use client";

import { useEffect, useState, type RefObject } from "react";

export function AnimatedBeam({
  containerRef,
  fromRef,
  toRef,
  duration = 3,
  delay = 0,
  pathWidth = 2,
  gradientStartColor = "#38bdf8",
  gradientStopColor = "#8b5cf6",
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  fromRef: RefObject<HTMLDivElement | null>;
  toRef: RefObject<HTMLDivElement | null>;
  duration?: number;
  delay?: number;
  pathWidth?: number;
  gradientStartColor?: string;
  gradientStopColor?: string;
}) {
  const [path, setPath] = useState<{ d: string; length: number } | null>(null);

  useEffect(() => {
    const update = () => {
      const container = containerRef.current;
      const from = fromRef.current;
      const to = toRef.current;
      if (!container || !from || !to) return;
      const root = container.getBoundingClientRect();
      const start = from.getBoundingClientRect();
      const end = to.getBoundingClientRect();
      const x1 = start.left + start.width / 2 - root.left;
      const y1 = start.top + start.height / 2 - root.top;
      const x2 = end.left + end.width / 2 - root.left;
      const y2 = end.top + end.height / 2 - root.top;
      const curve = Math.max(18, Math.abs(x2 - x1) * 0.25);
      const d = `M ${x1} ${y1} C ${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}`;
      setPath({ d, length: Math.hypot(x2 - x1, y2 - y1) * 1.4 });
    };
    update();
    const observer = new ResizeObserver(update);
    if (containerRef.current) observer.observe(containerRef.current);
    window.addEventListener("resize", update);
    return () => { observer.disconnect(); window.removeEventListener("resize", update); };
  }, [containerRef, fromRef, toRef]);

  if (!path) return null;
  return <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden="true"><defs><linearGradient id={`beam-${gradientStartColor}-${gradientStopColor}`} x1="0%" x2="100%"><stop offset="0%" stopColor={gradientStartColor} /><stop offset="100%" stopColor={gradientStopColor} /></linearGradient></defs><path d={path.d} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth={pathWidth + 3} /><path d={path.d} fill="none" stroke={`url(#beam-${gradientStartColor}-${gradientStopColor})`} strokeWidth={pathWidth} strokeDasharray={`${path.length * 0.18} ${path.length}`} strokeLinecap="round" style={{ "--beam-length": `${path.length}px`, animation: `animated-beam-flow ${duration}s linear ${delay}s infinite` } as React.CSSProperties} /></svg>;
}