"use client";

import { Bell, BookOpen, Check, Sparkles } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function DashboardActions() {
  const [read, setRead] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <div className="relative flex items-center gap-2">
      <Button plain variant="ghost" size="sm" className="hidden gap-2 sm:flex" onClick={() => router.push("/dashboard/docs")}>
          <BookOpen className="h-4 w-4" />
          Docs
      </Button>
      <Button plain variant="ghost" size="icon" aria-label="Notifikasi" className="relative" onClick={() => setOpen((v) => !v)}>
        <Bell className="h-4 w-4" />
        {!read ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#f5a623]" /> : null}
      </Button>
      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="fixed right-4 top-[4.5rem] z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-cyan-400/20 bg-[#060c1a]/95 p-4 text-white shadow-2xl backdrop-blur-xl">
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-500/15 text-cyan-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">HookRouter update</p>
                  <Badge className="border-0 bg-cyan-500/20 text-cyan-300">Baru</Badge>
                </div>
                <p className="text-xs leading-relaxed text-white/70">Dashboard baru dengan playground, billing, dan API key tools yang lebih cepat.</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="mt-4 w-full justify-start text-white/80 hover:bg-white/10 hover:text-white" onClick={() => { setRead(true); setOpen(false); }}>
              <Check className="mr-2 h-4 w-4" /> Tandai sudah dibaca
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function FloatingContact() {
  return (
    <div className="fixed bottom-5 right-5 z-40">
      <a href="https://wa.me/6281295034993" aria-label="WhatsApp" target="_blank" rel="noreferrer" className="grid h-12 w-12 place-items-center rounded-2xl border border-white/15 bg-[#00695c] text-white shadow-[0_12px_35px_rgba(0,105,92,.35)] transition hover:scale-105 hover:bg-[#00564b]">
        <svg viewBox="0 0 256 259" className="h-7 w-7" aria-hidden="true">
          <path d="M67.663 221.823 71.848 223.916C89.287 234.379 108.819 239.262 128.351 239.262c61.385 0 111.609-50.224 111.609-111.609 0-29.297-11.858-57.897-32.785-78.824-20.927-20.927-48.829-32.785-78.824-32.785-61.385 0-111.609 50.224-110.912 112.307 0 20.927 6.278 41.156 16.741 58.595l2.791 4.185-11.161 41.156 41.853-10.463Z" fill="#00E676" />
          <path d="M219.033 37.668C195.316 13.253 162.531 0 129.048 0 57.897 0 .698 57.897 1.395 128.351c0 22.322 6.278 43.946 16.741 63.478L0 258.096l67.663-17.439c18.835 10.464 39.761 15.347 60.688 15.347 70.453 0 127.653-57.897 127.653-128.351 0-34.18-13.254-66.268-36.971-99.985ZM129.048 234.379c-18.834 0-37.668-4.883-53.712-14.649l-4.185-2.092-40.459 10.463 10.464-39.761-2.791-4.185C7.673 134.629 22.322 69.058 72.546 38.366c50.224-30.693 115.794-16.044 146.487 34.18 30.692 50.224 16.044 115.794-34.18 146.487-16.044 10.463-35.576 15.346-55.805 15.346Zm61.385-77.429-7.673-3.488s-11.161-4.883-18.137-8.37c-.698-.698-1.395-.698-2.093-.698-2.092 0-3.488.698-4.883 1.395 0 0-.697.698-10.463 11.859-1.395 1.395-2.093 2.092-3.488 2.092h-.698c-.697 0-2.092-.697-2.79-1.395l-3.488-1.395c-7.673-3.488-14.649-7.673-20.229-13.254-1.395-1.395-3.488-2.79-4.883-4.185-4.883-4.883-9.766-10.463-13.253-16.741l-.698-1.395c-.697-.698-.697-1.395-1.395-2.791 0-1.395 0-2.79.698-3.488 0 0 2.79-3.488 4.883-5.58 1.395-1.395 2.093-3.488 3.488-4.883 1.395-2.093 2.093-4.883 1.395-6.976-.698-3.488-9.068-22.322-11.161-26.507-1.395-2.093-2.79-2.79-4.883-3.488h-2.093c-1.395 0-3.488 0-5.58 0-1.395 0-2.79.698-4.185.698l-.698.697c-1.395.698-2.79 2.093-4.185 2.791-1.395 1.395-2.093 2.79-3.488 4.185-4.883 6.278-7.673 13.951-7.673 21.624 0 5.58 1.395 11.161 3.488 16.044l.697 2.092c6.278 13.254 14.649 25.112 25.81 35.576l2.79 2.79c2.093 2.093 4.185 3.488 5.58 5.58 14.65 12.556 31.39 21.625 50.224 26.508 2.093.697 4.883.697 6.976 1.395 2.092 0 4.883 0 6.975 0 3.488 0 7.674-1.395 10.464-2.791 2.092-1.395 3.488-1.395 4.883-2.79l1.395-1.395c1.395-1.395 2.79-2.093 4.185-3.488 1.395-1.395 2.79-2.79 3.488-4.185 1.395-2.79 2.092-6.278 2.79-9.766v-4.883c0 0-.697-.698-2.092-1.395Z" fill="#fff" />
        </svg>
      </a>
    </div>
  );
}