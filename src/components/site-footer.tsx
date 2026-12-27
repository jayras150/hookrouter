"use client";

import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-medium text-foreground">© {new Date().getFullYear()} HookRouter</p>
          <p className="mt-1">AI Gateway</p>
        </div>
        <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Tautan legal">
          <Link className="hover:text-foreground" href="/privacy">Privacy Policy</Link>
          <Link className="hover:text-foreground" href="/terms">Terms of Service</Link>
          <Link className="hover:text-foreground" href="/refund-policy">Refund Policy</Link>
          <Link className="hover:text-foreground" href="/cookie-policy">Cookie Policy</Link>
          <button
            type="button"
            className="hover:text-foreground"
            onClick={() => window.dispatchEvent(new Event("hookrouter:open-cookie-settings"))}
          >
            Pengaturan Cookie
          </button>
        </nav>
      </div>
    </footer>
  );
}