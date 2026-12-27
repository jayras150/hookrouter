"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const RainbowButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(({ className, children, ...props }, ref) => (
  <button ref={ref} className={cn("rainbow-button", className)} {...props}><span className="relative z-10">{children}</span></button>
));
RainbowButton.displayName = "RainbowButton";