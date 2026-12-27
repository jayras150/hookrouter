"use client";

import { useState } from "react";

export function CopyEndpointButton({ endpoint }: { endpoint: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(endpoint);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return <button type="button" className="text-xs text-muted-foreground hover:text-foreground" title="Salin endpoint" onClick={copy} aria-label="Salin endpoint">{copied ? "✓" : "⧉"}</button>;
}