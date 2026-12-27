"use client";

import React from "react";
import { motion, type MotionProps } from "motion/react";

import { cn } from "@/lib/utils";

interface ShinyButtonProps
  extends Omit<React.HTMLAttributes<HTMLElement>, keyof MotionProps>,
    MotionProps {
  children: React.ReactNode;
  className?: string;
}

export const ShinyButton = React.forwardRef<HTMLButtonElement, ShinyButtonProps>(
  ({ children, className, ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        initial={{ "--x": "100%", scale: 0.98 } as never}
        animate={{ "--x": "-100%", scale: 1 } as never}
        whileTap={{ scale: 0.96 }}
        transition={{
          repeat: Infinity,
          repeatType: "loop",
          repeatDelay: 1.5,
          type: "spring",
          stiffness: 20,
          damping: 15,
          mass: 2,
          scale: {
            type: "spring",
            stiffness: 200,
            damping: 5,
            mass: 0.5,
          },
        }}
        className={cn(
          "relative inline-flex items-center justify-center gap-2 rounded-xl border border-amber-200/20 bg-white/5 px-5 py-2.5 text-sm font-medium backdrop-blur-xl transition-shadow duration-300 ease-in-out hover:border-amber-200/40 hover:shadow-[0_0_20px_rgba(212,175,55,0.2)]",
          className
        )}
        {...props}
      >
        <span
          className="relative flex items-center gap-2 tracking-wide text-foreground"
          style={{
            maskImage:
              "linear-gradient(-75deg, rgba(255,255,255,1) calc(var(--x) + 20%), transparent calc(var(--x) + 30%), rgba(255,255,255,1) calc(var(--x) + 100%))",
          }}
        >
          {children}
        </span>
        <span
          style={{
            mask: "linear-gradient(#000, #000) content-box exclude, linear-gradient(#000, #000)",
            WebkitMask:
              "linear-gradient(#000, #000) content-box exclude, linear-gradient(#000, #000)",
            backgroundImage:
              "linear-gradient(-75deg, rgba(255,230,170,0.1) calc(var(--x) + 20%), rgba(255,230,170,0.5) calc(var(--x) + 25%), rgba(255,230,170,0.1) calc(var(--x) + 100%))",
          }}
          className="pointer-events-none absolute inset-0 z-10 block rounded-[inherit] p-px"
        />
      </motion.button>
    );
  }
);

ShinyButton.displayName = "ShinyButton";
