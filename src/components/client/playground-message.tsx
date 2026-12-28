"use client";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Preview = { language: string; code: string };

export function MessageContent({ content, onPreview }: { content: string; onPreview: (preview: Preview) => void }) {
  const parts = content.split(/```([^\n`]*)\n([\s\S]*?)```/g);
  return <div className="min-w-0 space-y-3">{parts.map((part, index) => {
    if (index % 3 === 1) return null;
    if (index % 3 === 2) {
      const language = parts[index - 1].trim().toLowerCase();
      return <div key={index} className="overflow-hidden rounded-xl border bg-background">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2 text-xs text-muted-foreground">
          <span>{language || "code"}</span>
          <div className="flex gap-2">
            {language === "html" && <Button type="button" variant="ghost" size="sm" onClick={() => onPreview({ language, code: part })}>Pratinjau HTML</Button>}
            <Button type="button" variant="ghost" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(part); toast.success("Kode disalin."); } catch { toast.error("Gagal menyalin kode."); } }}>Salin kode</Button>
          </div>
        </div>
        <pre className="overflow-x-auto p-4 text-xs"><code>{part}</code></pre>
      </div>;
    }
    return part ? <p key={index} className="whitespace-pre-wrap break-words leading-relaxed">{part}</p> : null;
  })}</div>;
}
