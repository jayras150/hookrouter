"use client";

import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode } from "react";

export interface MagicCardProps extends HTMLAttributes<HTMLDivElement> {
  gradientSize?: number;
  gradientColor?: string;
  gradientOpacity?: number;
  gradientFrom?: string;
  gradientTo?: string;
  children?: ReactNode;
}

export function MagicCard({ gradientSize = 220, gradientColor = "#334155", gradientOpacity = 0.24, gradientFrom = "#94a3b8", gradientTo = "#64748b", className, style, children, onPointerMove, onPointerLeave, ...props }: MagicCardProps) {
  const rootRef = useRef<HTMLDivElement>(null); const target = useRef({ x: -300, y: -300, o: 0 }); const current = useRef({ x: -300, y: -300, o: 0 }); const raf = useRef<number | null>(null);
  function apply() { const element = rootRef.current; if (!element) return; element.style.setProperty("--mc-x", `${current.current.x}px`); element.style.setProperty("--mc-y", `${current.current.y}px`); element.style.setProperty("--mc-o", `${current.current.o}`); }
  function loop() { const next = target.current; const value = current.current; value.x += (next.x - value.x) * .16; value.y += (next.y - value.y) * .16; value.o += (next.o - value.o) * .12; apply(); raf.current = Math.abs(next.x-value.x)<.5 && Math.abs(next.y-value.y)<.5 && Math.abs(next.o-value.o)<.01 ? null : requestAnimationFrame(loop); }
  function start() { if (raf.current === null) raf.current = requestAnimationFrame(loop); }
  function handleMove(event: PointerEvent<HTMLDivElement>) { const element = rootRef.current; if (element) { const rect = element.getBoundingClientRect(); target.current = { x: event.clientX - rect.left, y: event.clientY - rect.top, o: 1 }; if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { current.current = { ...target.current }; apply(); } else start(); } onPointerMove?.(event); }
  function handleLeave(event: PointerEvent<HTMLDivElement>) { target.current.o = 0; start(); onPointerLeave?.(event); }
  useEffect(() => () => { if (raf.current !== null) cancelAnimationFrame(raf.current); }, []);
  return <div ref={rootRef} onPointerMove={handleMove} onPointerLeave={handleLeave} className={`magic-card ${className ?? ""}`} style={{ "--mc-size": `${gradientSize}px`, "--mc-color": gradientColor, "--mc-opacity": gradientOpacity, "--mc-from": gradientFrom, "--mc-to": gradientTo, ...style } as CSSProperties} {...props}><span className="magic-card-spot" aria-hidden="true" /><span className="magic-card-border" aria-hidden="true" /><div className="magic-card-content">{children}</div><style>{`.magic-card{position:relative;display:flex;flex-direction:column;width:100%;height:100%;overflow:hidden;border-radius:0.75rem;border:1px solid var(--border);background:var(--card);color:var(--card-foreground);--mc-x:-300px;--mc-y:-300px;--mc-o:0}.magic-card-spot{position:absolute;inset:0;pointer-events:none;opacity:calc(var(--mc-o)*var(--mc-opacity));background:radial-gradient(var(--mc-size) circle at var(--mc-x) var(--mc-y),var(--mc-color),transparent 70%)}.magic-card-border{position:absolute;inset:0;padding:1px;border-radius:inherit;pointer-events:none;opacity:var(--mc-o);background:radial-gradient(calc(var(--mc-size)*.85) circle at var(--mc-x) var(--mc-y),var(--mc-from),var(--mc-to),transparent 65%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);mask-composite:exclude}.magic-card-content{position:relative;z-index:1;display:flex;flex-direction:column;flex:1}`}</style></div>;
}

export default MagicCard;