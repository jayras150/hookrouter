"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoreHorizontal, Plus, Search, Copy, Check, Cpu, Eye, Boxes, Zap } from "lucide-react";
import { formatIDR, formatCompact } from "@/lib/utils";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { MagicCard } from "@/components/magicui/magic-card";

export interface ModelAliasRow {
  id: string;
  slug: string;
  name: string;
  category: "CHAT" | "VISION" | "EMBEDDING";
  upstreamModel: string;
  contextWindow: number;
  maxOutputTokens: number;
  rpm: number;
  priceInput: number;
  priceOutput: number;
  active: boolean;
  inputMultiplier: number;
  outputMultiplier: number;
  cachedMultiplier: number;
  pricingConfigured: boolean;
}

const CATEGORY_VARIANT = {
  CHAT: "default",
  VISION: "info",
  EMBEDDING: "warning",
} as const;

export function ModelsTable({ models }: { models: ModelAliasRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editModel, setEditModel] = useState<ModelAliasRow | null>(null);
  const [editPriceInput, setEditPriceInput] = useState("");
  const [editPriceOutput, setEditPriceOutput] = useState("");
  const [editRpm, setEditRpm] = useState("");
  const [editInputMultiplier, setEditInputMultiplier] = useState("1");
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "CHAT" | "VISION" | "EMBEDDING">("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const allSelected = models.length > 0 && selected.length === models.length;

  const filteredModels = models.filter((m) => {
    if (categoryFilter !== "ALL" && m.category !== categoryFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      m.slug.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.upstreamModel.toLowerCase().includes(q)
    );
  });

  function copySlug(id: string, slug: string) {
    navigator.clipboard.writeText(slug).then(() => {
      setCopiedId(id);
      toast.success(`Model ID "${slug}" disalin.`);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    });
  }

  function toggleSelected(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function toggleAll() {
    setSelected(allSelected ? [] : models.map((model) => model.id));
  }

  async function removeSelected() {
    await Promise.all(selected.map((id) => fetch(`/api/admin/models/${id}`, { method: "DELETE" })));
    toast.success(`${selected.length} model dihapus.`);
    setSelected([]);
    router.refresh();
  }
  const [form, setForm] = useState({
    slug: "",
    name: "",
    category: "CHAT",
    upstreamModel: "solar-mini-4",
    contextWindow: "128000",
    maxOutputTokens: "4096",
    rpm: "60",
    tpm: "1000000",
    priceInput: "1000",
    priceOutput: "3000",
  });

  async function createModel() {
    const res = await fetch("/api/admin/models", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: form.slug,
        name: form.name,
        category: form.category,
        upstreamModel: form.upstreamModel,
        contextWindow: Number(form.contextWindow),
        maxOutputTokens: Number(form.maxOutputTokens),
        rpm: Number(form.rpm),
        tpm: Number(form.tpm),
        priceInput: Number(form.priceInput),
        priceOutput: Number(form.priceOutput),
      }),
    });
    if (res.ok) {
      setOpen(false);
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Gagal membuat model.");
    }
  }

  async function toggle(id: string, active: boolean) {
    await fetch(`/api/admin/models/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    router.refresh();
  }

  function openEdit(model: ModelAliasRow) {
    setEditModel(model);
    setEditPriceInput(String(model.priceInput));
    setEditPriceOutput(String(model.priceOutput));
    setEditRpm(String(model.rpm));
    setEditInputMultiplier(String(model.inputMultiplier));
  }

  async function saveEdit() {
    if (!editModel) return;
    const res = await fetch(`/api/admin/models/${editModel.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        priceInput: Number(editPriceInput),
        priceOutput: Number(editPriceOutput),
        rpm: Number(editRpm),
      }),
    });
    if (!res.ok) {
      toast.error("Gagal menyimpan harga/RPM model.");
      return;
    }
    const multiplier = Number(editInputMultiplier);
    const pricingRes = await fetch("/api/admin/multipliers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modelId: editModel.id, displayName: editModel.name, inputPriceIdrPer1k: editModel.priceInput / 1000, outputPriceIdrPer1k: editModel.priceOutput / 1000, inputMultiplier: multiplier, outputMultiplier: multiplier, cachedMultiplier: multiplier, isActive: true }) });
    if (!pricingRes.ok) { toast.error("Harga tersimpan, tetapi multiplier gagal disimpan."); return; }
    toast.success("Harga dan RPM model diperbarui.");
    setEditModel(null);
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-between gap-2">
        <Button variant="destructive" disabled={selected.length === 0} onClick={() => setDeleteId("bulk")}>
          Hapus terpilih ({selected.length})
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Tambah Model
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Tambah Model</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Slug publik</Label>
                  <Input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="claude-3-5-sonnet"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Nama tampil</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Claude 3.5 Sonnet"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Kategori</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="CHAT">Chat</option>
                    <option value="VISION">Vision</option>
                    <option value="EMBEDDING">Embedding</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Upstream model</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                    value={form.upstreamModel}
                    onChange={(e) =>
                      setForm({ ...form, upstreamModel: e.target.value })
                    }
                  >
                    <option value="solar-mini-4">solar-mini-4</option>
                    <option value="solar-pro-4">solar-pro-4</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>Context Window</Label>
                  <Input
                    type="number"
                    value={form.contextWindow}
                    onChange={(e) => setForm({ ...form, contextWindow: e.target.value })}
                  />
                </div>
                <div className="space-y-1"><Label>Multiplier (x)</Label><Input type="number" min={0.01} step={0.1} value={editInputMultiplier} onChange={(e) => setEditInputMultiplier(e.target.value)} /></div>
                <div className="space-y-1">
                  <Label>Max Output</Label>
                  <Input
                    type="number"
                    value={form.maxOutputTokens}
                    onChange={(e) => setForm({ ...form, maxOutputTokens: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>RPM</Label>
                  <Input
                    type="number"
                    value={form.rpm}
                    onChange={(e) => setForm({ ...form, rpm: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Harga Input (per 1M token, IDR)</Label>
                  <Input
                    type="number"
                    value={form.priceInput}
                    onChange={(e) => setForm({ ...form, priceInput: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Harga Output (per 1M token, IDR)</Label>
                  <Input
                    type="number"
                    value={form.priceOutput}
                    onChange={(e) => setForm({ ...form, priceOutput: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button
                disabled={!form.slug || !form.name}
                onClick={createModel}
              >
                Simpan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Toolbar Search & Filter */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari slug, nama, atau upstream model..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "CHAT", "VISION", "EMBEDDING"] as const).map((cat) => {
            const active = categoryFilter === cat;
            const label = cat === "ALL" ? "Semua" : cat === "CHAT" ? "Chat" : cat === "VISION" ? "Vision" : "Embedding";
            const count = cat === "ALL" ? models.length : models.filter((m) => m.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {label}
                <span className="opacity-70">{count}</span>
              </button>
            );
          })}
          {models.length > 0 ? (
            <label className="ml-1 inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Pilih semua model" />
              Pilih semua
            </label>
          ) : null}
        </div>
      </div>

      {/* Bento / Card Grid */}
      {filteredModels.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">
            {models.length === 0
              ? "Belum ada model. Klik tombol Tambah Model untuk menambahkan model pertama."
              : "Tidak ada model yang cocok dengan pencarian."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredModels.map((m) => {
            const Icon = m.category === "VISION" ? Eye : m.category === "EMBEDDING" ? Boxes : Cpu;
            const isCopied = copiedId === m.id;
            return (
              <MagicCard key={m.id} className="transition-transform duration-200 hover:-translate-y-0.5">
                <div className="flex h-full flex-col justify-between gap-4 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <Checkbox
                        checked={selected.includes(m.id)}
                        onCheckedChange={() => toggleSelected(m.id)}
                        aria-label={`Pilih ${m.slug}`}
                        className="mt-1"
                      />
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-muted/60 text-foreground">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <p className="truncate font-mono text-sm font-semibold">{m.slug}</p>
                          <button
                            type="button"
                            onClick={() => copySlug(m.id, m.slug)}
                            title="Salin slug"
                            className="shrink-0 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">{m.name}</p>
                      </div>
                    </div>
                    <Badge variant={CATEGORY_VARIANT[m.category]} className="shrink-0">
                      {m.category}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border/60 bg-muted/35 p-3 text-xs">
                    <div>
                      <p className="text-muted-foreground">Upstream</p>
                      <p className="mt-0.5 truncate font-mono font-medium">{m.upstreamModel}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Context / Max Out</p>
                      <p className="mt-0.5 font-medium tabular-nums">
                        {formatCompact(m.contextWindow)} / {formatCompact(m.maxOutputTokens)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Input / 1M</p>
                      <p className="mt-0.5 font-semibold tabular-nums">{formatIDR(m.priceInput)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Output / 1M</p>
                      <p className="mt-0.5 font-semibold tabular-nums">{formatIDR(m.priceOutput)}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5">
                        <Switch checked={m.active} onCheckedChange={(v) => toggle(m.id, v)} />
                        <span className="text-muted-foreground">{m.active ? "Aktif" : "Off"}</span>
                      </label>
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-muted-foreground">
                        <Zap className="h-3 w-3 text-amber-500" />x{m.inputMultiplier}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="sm" onClick={() => openEdit(m)}>Edit</Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button plain variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDeleteId(m.id)}>
                            Hapus
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              </MagicCard>
            );
          })}
        </div>
      )}
      <ConfirmDialog open={deleteId !== null} title="Hapus model?" description={deleteId === "bulk" ? `Hapus ${selected.length} model yang dipilih?` : "Log terkait akan tetap ada tanpa model alias."} onCancel={() => setDeleteId(null)} onConfirm={async () => { if (deleteId === "bulk") await removeSelected(); else if (deleteId) { await fetch(`/api/admin/models/${deleteId}`, { method: "DELETE" }); router.refresh(); } setDeleteId(null); }} />
      <Dialog open={editModel !== null} onOpenChange={(open) => !open && setEditModel(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Model</DialogTitle></DialogHeader>
          {editModel ? <div className="grid gap-4">
            <div><p className="font-mono text-sm font-semibold">{editModel.slug}</p><p className="text-sm text-muted-foreground">{editModel.name}</p></div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1"><Label>Harga Input / 1M (IDR)</Label><Input type="number" min={0} value={editPriceInput} onChange={(e) => setEditPriceInput(e.target.value)} /></div>
                <div className="space-y-1"><Label>Harga Output / 1M (IDR)</Label><Input type="number" min={0} value={editPriceOutput} onChange={(e) => setEditPriceOutput(e.target.value)} /></div>
                <div className="space-y-1"><Label>RPM</Label><Input type="number" min={1} value={editRpm} onChange={(e) => setEditRpm(e.target.value)} /></div>
              </div>
              <div className="space-y-1"><Label>Multiplier (x)</Label><Input type="number" min={0.01} step={0.1} value={editInputMultiplier} onChange={(e) => setEditInputMultiplier(e.target.value)} /></div>
          </div> : null}
          <DialogFooter><Button variant="outline" onClick={() => setEditModel(null)}>Batal</Button><Button onClick={saveEdit}>Simpan</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}