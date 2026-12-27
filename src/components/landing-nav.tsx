"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AnimatedThemeToggler } from "@/components/magicui/animated-theme-toggler";
import { Menu, X, ArrowRight } from "lucide-react";
import { useState } from "react";
import { AnimatedLogo } from "@/components/magicui/animated-logo";
import { ShimmerButton } from "@/components/magicui/shimmer-button";
import { ShinyButton } from "@/components/magicui/shiny-button";
import { useUser, UserButton } from "@clerk/nextjs";

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const { isLoaded, isSignedIn, user } = useUser();
  const displayName = user?.firstName ?? user?.username ?? user?.emailAddresses[0]?.emailAddress ?? "Akun";

  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-background/75 backdrop-blur-xl supports-[backdrop-filter]:bg-background/55">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <AnimatedLogo className="h-10 w-44 sm:h-11 sm:w-48" />
        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-amber-200/20 bg-black/25 p-1 shadow-[inset_0_1px_0_rgba(255,230,170,.16),0_12px_35px_rgba(0,0,0,.24)] backdrop-blur-xl md:flex">
          <Link href="/pricing" className="rounded-full px-5 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-amber-200/10 hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300">Pricing</Link>
          <Link href="/docs" className="rounded-full px-5 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-amber-200/10 hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300">Dokumentasi</Link>
        </div>
        <div className="hidden items-center gap-3 md:flex">
          <AnimatedThemeToggler />
          {isLoaded && isSignedIn ? <div className="flex items-center gap-3"><Link href="/dashboard"><ShinyButton className="rounded-xl px-4 py-2">Dashboard</ShinyButton></Link><span className="text-xs text-muted-foreground">{displayName}</span><UserButton /></div> : <div className="flex items-center gap-2"><Link href="/sign-in"><Button plain variant="ghost" className="rounded-xl">Masuk</Button></Link><Link href="/sign-up"><ShimmerButton className="rounded-xl px-5 py-2 text-sm font-medium">Mulai Gratis <ArrowRight className="ml-1.5 h-4 w-4" /></ShimmerButton></Link></div>}
        </div>
        <div className="flex items-center gap-2 md:hidden"><AnimatedThemeToggler /><Button plain variant="ghost" size="icon" aria-label={open ? "Tutup menu" : "Buka menu"} onClick={() => setOpen((value) => !value)}>{open ? <X /> : <Menu />}</Button></div>
      </div>
      {open ? <div className="border-t border-white/10 bg-background/95 px-4 py-4 md:hidden"><div className="mx-auto grid max-w-7xl gap-2"><Link onClick={() => setOpen(false)} href="/pricing" className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-accent">Pricing</Link><Link onClick={() => setOpen(false)} href="/docs" className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-accent">Dokumentasi</Link>{isLoaded && isSignedIn ? <div className="flex items-center justify-between gap-2"><Link onClick={() => setOpen(false)} href="/dashboard" className="flex-1"><Button className="w-full rounded-xl">Dashboard</Button></Link><UserButton /></div> : <div className="grid grid-cols-2 gap-2"><Link onClick={() => setOpen(false)} href="/sign-in"><Button variant="outline" className="w-full rounded-xl">Masuk</Button></Link><Link onClick={() => setOpen(false)} href="/sign-up"><Button className="w-full rounded-xl">Daftar</Button></Link></div>}</div></div> : null}
    </nav>
  );
}