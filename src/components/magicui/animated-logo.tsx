"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function AnimatedLogo({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const logo = logoRef.current;
    if (!canvas || !logo) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const colors = ["0,174,239", "0,140,255", "110,80,255", "190,235,255"];
    let animation = 0;
    let width = 0;
    let height = 0;
    let zone = { x: 0, y: 0, width: 0, height: 0 };
    let particles: Array<{ x: number; y: number; r: number; vx: number; vy: number; color: string; alpha: number; phase: number }> = [];
    let mouse = { x: -9999, y: -9999 };

    const spawn = (anywhere: boolean) => ({
      x: zone.x + Math.random() * zone.width,
      y: anywhere ? zone.y + Math.random() * zone.height : zone.y + zone.height + 4,
      r: Math.random() * 1.5 + 0.5,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -(Math.random() * 0.3 + 0.08),
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: Math.random() * 0.5 + 0.3,
      phase: Math.random() * Math.PI * 2,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = logo.getBoundingClientRect();
      width = rect.width + 96;
      height = rect.height + 64;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      zone = { x: 48, y: 32, width: width - 96, height: height - 64 };
      particles = Array.from({ length: 42 }, () => spawn(true));
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      for (let index = 0; index < particles.length; index += 1) {
        const particle = particles[index];
        if (!reduced) {
          particle.x += particle.vx + Math.sin(time / 900 + particle.phase) * 0.12;
          particle.y += particle.vy;
          const dx = particle.x - mouse.x;
          const dy = particle.y - mouse.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 64 && distance > 0) {
            particle.x += (dx / distance) * 0.9;
            particle.y += (dy / distance) * 0.9;
          }
          if (particle.y < zone.y - 4 || particle.x < zone.x - 8 || particle.x > zone.x + zone.width + 8) {
            particles[index] = spawn(false);
          }
        }
        const twinkle = 0.65 + 0.35 * Math.sin(time / 500 + particle.phase);
        context.beginPath();
        context.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
        context.fillStyle = `rgba(${particle.color},${particle.alpha * twinkle})`;
        context.shadowColor = `rgba(${particle.color},.9)`;
        context.shadowBlur = 7;
        context.fill();
        context.shadowBlur = 0;
      }
      for (let first = 0; first < particles.length; first += 1) {
        for (let second = first + 1; second < particles.length; second += 1) {
          const a = particles[first];
          const b = particles[second];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance < 58) {
            context.beginPath();
            context.moveTo(a.x, a.y);
            context.lineTo(b.x, b.y);
            context.strokeStyle = `rgba(0,174,239,${(1 - distance / 58) * 0.18})`;
            context.stroke();
          }
        }
      }
      if (!reduced) animation = requestAnimationFrame(draw);
    };

    const onResize = () => resize();
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onPointerLeave = () => { mouse = { x: -9999, y: -9999 }; };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerleave", onPointerLeave);
    resize();
    animation = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <Link href="/dashboard" aria-label="HookRouter dashboard" className={cn("relative block h-12 w-48", className)}>
      <canvas ref={canvasRef} className="pointer-events-none absolute -inset-x-12 -inset-y-8 z-0 h-[calc(100%+4rem)] w-[calc(100%+6rem)]" aria-hidden="true" />
      <div ref={logoRef} className="animated-logo relative z-10 h-full w-full">
        <Image src="/hookrouter.png" alt="HookRouter" fill sizes="192px" className="object-contain" priority />
      </div>
    </Link>
  );
}