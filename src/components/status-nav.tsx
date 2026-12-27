import Link from "next/link";
import { AnimatedLogo } from "@/components/magicui/animated-logo";

export function StatusNav() {
  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-background/75 backdrop-blur-xl supports-[backdrop-filter]:bg-background/55">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <AnimatedLogo className="h-10 w-44 sm:h-11 sm:w-48" />
        <div className="flex items-center gap-1 rounded-full border border-amber-200/20 bg-black/25 p-1 shadow-[inset_0_1px_0_rgba(255,230,170,.16),0_12px_35px_rgba(0,0,0,.24)] backdrop-blur-xl">
          <Link href="/pricing" className="rounded-full px-5 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-amber-200/10 hover:text-amber-100">
            Pricing
          </Link>
          <Link href="/docs" className="rounded-full px-5 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-amber-200/10 hover:text-amber-100">
            Documentation
          </Link>
        </div>
      </div>
    </nav>
  );
}
