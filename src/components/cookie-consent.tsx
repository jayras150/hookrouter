"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { loadAnalytics, loadMarketing, disableOptionalTracking } from "@/lib/analytics";

type Consent = {
  preferences: boolean;
  analytics: boolean;
  marketing: boolean;
};

const DEFAULT_CONSENT: Consent = {
  preferences: false,
  analytics: false,
  marketing: false,
};

export function CookieConsent() {
  const [consent, setConsent] = useState<Consent>(DEFAULT_CONSENT);
  const [hasDecision, setHasDecision] = useState(true);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Consent>(DEFAULT_CONSENT);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/consent", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { consent?: Consent | null }) => {
        if (cancelled) return;
        if (data.consent) {
          setConsent(data.consent);
          setDraft(data.consent);
          loadAnalytics(data.consent);
          loadMarketing(data.consent);
        } else {
          setHasDecision(false);
        }
      })
      .catch(() => {
        if (!cancelled) setHasDecision(false);
      });
    const openSettings = () => { setOpen(true); };
    window.addEventListener("hookrouter:open-cookie-settings", openSettings);
    return () => {
      cancelled = true;
      window.removeEventListener("hookrouter:open-cookie-settings", openSettings);
    };
  }, []);

  async function save(next: Consent) {
    try {
      const response = await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!response.ok) {
        console.error("Failed to save cookie consent:", response.status);
      }
    } catch (err) {
      console.error("Failed to save cookie consent:", err);
    } finally {
      setConsent(next);
      setDraft(next);
      setHasDecision(true);
      setOpen(false);
      if (next.analytics) loadAnalytics(next);
      if (next.marketing) loadMarketing(next);
      if (!next.analytics && !next.marketing) disableOptionalTracking();
    }
  }

  function acceptAll() {
    void save({ preferences: true, analytics: true, marketing: true });
  }

  function rejectOptional() {
    void save(DEFAULT_CONSENT);
  }

  return (
    <>
      {!hasDecision ? (
        <section className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-3xl rounded-xl border bg-background p-5 shadow-2xl sm:inset-x-auto sm:right-5 sm:w-[min(100%-2rem,40rem)]">
          <h2 className="text-base font-semibold">Cookie settings</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Essential cookies are always active to keep the website secure and functional. Preference, analytics, and marketing cookies only activate after you consent to them.
          </p>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button plain variant="outline" onClick={rejectOptional}>Reject non-essential</Button>
            <Button plain variant="secondary" onClick={() => setOpen(true)}>Manage preferences</Button>
            <Button plain onClick={acceptAll}>Accept all</Button>
          </div>
        </section>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage cookie preferences</DialogTitle>
            <DialogDescription>
              You can change your choices at any time. Essential cookies cannot be turned off because they are required for security and basic functionality.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <ConsentRow title="Essential" description="Authentication session and application security." checked disabled />
            <ConsentRow title="Optional preferences" description="Stores your display and experience preferences." checked={draft.preferences} onCheckedChange={(checked) => setDraft({ ...draft, preferences: checked })} />
            <ConsentRow title="Analytics" description="Helps us understand website usage. Currently a safe placeholder only." checked={draft.analytics} onCheckedChange={(checked) => setDraft({ ...draft, analytics: checked })} />
            <ConsentRow title="Marketing / advertising" description="Prepared for future marketing integrations." checked={draft.marketing} onCheckedChange={(checked) => setDraft({ ...draft, marketing: checked })} />
          </div>
          <DialogFooter>
            <Button plain variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button plain onClick={() => void save(draft)}>Save preferences</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ConsentRow({ title, description, checked, disabled, onCheckedChange }: { title: string; description: string; checked: boolean; disabled?: boolean; onCheckedChange?: (checked: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
      <div><p className="text-sm font-medium">{title}</p><p className="text-xs text-muted-foreground">{description}</p></div>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} aria-label={title} />
    </div>
  );
}