"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function CountUp({
  end,
  duration = 1200,
  decimals = 0,
  className,
}: {
  end: number;
  duration?: number;
  decimals?: number;
  className?: string;
}) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let raf: number;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(end * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [end, duration]);

  return (
    <span className={cn("tabular-nums", className)}>
      {value.toLocaleString("id-ID", {
        maximumFractionDigits: decimals,
        minimumFractionDigits: decimals,
      })}
    </span>
  );
}