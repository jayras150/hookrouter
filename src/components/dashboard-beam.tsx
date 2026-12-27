"use client";

import { useRef } from "react";
import Image from "next/image";
import { AnimatedBeam } from "@/components/magicui/animated-beam";

const node = "relative z-10 grid size-10 shrink-0 place-items-center rounded-full border bg-background shadow-sm ring-4 ring-foreground/5";

export function DashboardBeam({ agent, agentLogo, model, modelLogo }: { agent: string; agentLogo?: string; model: string; modelLogo?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fromRef = useRef<HTMLDivElement>(null);
  const toRef = useRef<HTMLDivElement>(null);
  return <div ref={containerRef} data-dashboard-beam className="dashboard-beam-mobile relative mx-auto mb-2 flex h-20 w-full max-w-2xl items-center justify-between gap-6 px-8 sm:px-16"><div className={node} ref={fromRef}>{agentLogo ? <Image src={agentLogo} alt="Agent" width={22} height={22} className="object-contain" /> : null}</div><div className={node} ref={toRef}>{modelLogo ? <Image src={modelLogo} alt={`${model} logo`} width={22} height={22} className="object-contain" /> : null}</div><AnimatedBeam containerRef={containerRef} fromRef={fromRef} toRef={toRef} duration={2} /></div>;
}