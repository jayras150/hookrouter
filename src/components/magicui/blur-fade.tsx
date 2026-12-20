"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

type FadeDirection = "up" | "down" | "left" | "right";

export function BlurFade({
  children,
  className,
  delay = 0,
  direction = "up",
  blur = "6px",
  inView = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: FadeDirection;
  blur?: string;
  inView?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(inView);

  useEffect(() => {
    if (inView) {
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView]);

  const style: CSSProperties = {
    opacity: visible ? 1 : 0,
    filter: visible ? "blur(0px)" : `blur(${blur})`,
    transform: visible
      ? "translateY(0) translateX(0)"
      : direction === "up"
        ? "translateY(24px)"
        : direction === "down"
          ? "translateY(-24px)"
          : direction === "left"
            ? "translateX(24px)"
            : "translateX(-24px)",
    transition: `opacity 0.6s ease ${delay}ms, filter 0.6s ease ${delay}ms, transform 0.6s ease ${delay}ms`,
  };

  return (
    <div ref={ref} className={cn("will-change-transform", className)} style={style}>
      {children}
    </div>
  );
}