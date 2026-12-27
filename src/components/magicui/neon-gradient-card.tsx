import { cn } from "@/lib/utils";
import { useState } from "react";

export function NeonGradientCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [active, setActive] = useState(false);
  return (
    <div onPointerEnter={() => setActive(true)} onPointerLeave={() => setActive(false)} className={cn("relative flex overflow-hidden rounded-3xl p-[1px] shadow-2xl", className)}>
      <div className={cn("pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,#ff2975,#00fff1,#ff2975)] opacity-0 blur-[1px] transition-opacity duration-300", active && "opacity-80")} />
      <div className="relative z-10 flex w-full rounded-[calc(1.5rem-1px)] border border-white/10 bg-card backdrop-blur-xl">
        {children}
      </div>
    </div>
  );
}