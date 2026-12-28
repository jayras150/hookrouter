"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MagicCard } from "@/components/magicui/magic-card";
import { formatIDR, formatCompact } from "@/lib/utils";
import { ModelReliability } from "@/components/model-reliability";
import { toast } from "sonner";
import { Search, Copy, Check, Cpu, Zap, Eye, Boxes, type LucideIcon } from "lucide-react";

type CatalogModel = {
  id: string;
  slug: string;
  name: string;
  category: string;
  contextWindow: number;
  rpm?: number;
  priceInput: number;
  priceOutput: number;
  inputMultiplier: number;
};

type ModelLog = { modelAliasId: string; statusCode: number; createdAt: string };

const CATEGORY_VARIANT: Record<string, "default" | "info" | "warning"> = {
  CHAT: "default",
  VISION: "info",
  EMBEDDING: "warning",
};

const CATEGORY_ICON: Record<string, LucideIcon> = {
  CHAT: Cpu,
  VISION: Eye,
  EMBEDDING: Boxes,
};

export function ModelCatalogGrid({
  models,
  logs = [],
}: {
  models: CatalogModel[];
  logs?: ModelLog[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"ALL" | "CHAT" | "VISION" | "EMBEDDING">("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter((m) => {
      if (category !== "ALL" && m.category !== category) return false;
      if (!q) return true;
      return (
        m.slug.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [models, query, category]);

  function copySlug(id: string, slug: string) {
    navigator.clipboard.writeText(slug).then(() => {
      setCopiedId(id);
      toast.success(`Model ID "${slug}" disalin.`);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    });
  }

  const categories: Array<{ key: "ALL" | "CHAT" | "VISION" | "EMBEDDING"; label: string }> = [
    { key: "ALL", label: "Semua" },
    { key: "CHAT", label: "Chat" },
    { key: "VISION", label: "Vision" },
    { key: "EMBEDDING", label: "Embedding" },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar: Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau slug model..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = category === cat.key;
            const count =
              cat.key === "ALL"
                ? models.length
                : models.filter((m) => m.category === cat.key).length;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {cat.label}
                <span className="opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bento / Card Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">
            {models.length === 0
              ? "Belum ada model aktif."
              : "Tidak ada model yang cocok dengan pencarian."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((model) => {
            const Icon = CATEGORY_ICON[model.category];
            const modelLogs = logs.filter((log) => log.modelAliasId === model.id);
            const isCopied = copiedId === model.id;
            return (
              <MagicCard key={model.id} className="transition-transform duration-200 hover:-translate-y-0.5">
                <div className="flex h-full flex-col justify-between gap-4 p-5">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-muted/60 text-foreground">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-mono text-sm font-semibold">
                            {model.slug}
                          </span>
                          <button
                            type="button"
                            onClick={() => copySlug(model.id, model.slug)}
                            title="Salin model ID"
                            className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">{model.name}</p>
                      </div>
                    </div>
                    <Badge variant={CATEGORY_VARIANT[model.category]} className="shrink-0">
                      {model.category}
                    </Badge>
                  </div>

                  {/* Specs */}
                  <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border/60 bg-muted/35 p-3 text-xs">
                    <div>
                      <p className="text-muted-foreground">Input / 1M</p>
                      <p className="mt-0.5 font-semibold tabular-nums">
                        {formatIDR(model.priceInput)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Output / 1M</p>
                      <p className="mt-0.5 font-semibold tabular-nums">
                        {formatIDR(model.priceOutput)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Context Window</p>
                      <p className="mt-0.5 font-medium tabular-nums">
                        {formatCompact(model.contextWindow)} token
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Multiplier</p>
                      <p className="mt-0.5 inline-flex items-center gap-1 font-mono font-semibold">
                        <Zap className="h-3 w-3 text-amber-500" />x{model.inputMultiplier}
                      </p>
                    </div>
                  </div>

                  {/* Footer / Reliability */}
                  <div className="space-y-2">
                    {modelLogs.length > 0 ? <ModelReliability logs={modelLogs} /> : null}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {model.rpm ? `${model.rpm} RPM` : "Siap digunakan"}
                      </span>
                      <Badge variant="success">Tersedia</Badge>
                    </div>
                  </div>
                </div>
              </MagicCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
