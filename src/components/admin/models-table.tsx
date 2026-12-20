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
import { MoreHorizontal, Plus } from "lucide-react";
import { formatIDR, formatCompact } from "@/lib/utils";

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
}

const CATEGORY_VARIANT = {
  CHAT: "default",
  VISION: "info",
  EMBEDDING: "warning",
} as const;

export function ModelsTable({ models }: { models: ModelAliasRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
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
      alert(data.error ?? "Gagal membuat model.");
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

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Tambah Model
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Tambah Model Masking</DialogTitle>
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

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Slug / Nama</TableHead>
            <TableHead>Kategori</TableHead>
            <TableHead>Upstream</TableHead>
            <TableHead>Context</TableHead>
            <TableHead>Max Out</TableHead>
            <TableHead>Harga (1M)</TableHead>
            <TableHead>RPM</TableHead>
            <TableHead>Aktif</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {models.map((m) => (
            <TableRow key={m.id}>
              <TableCell>
                <p className="font-mono text-xs font-medium">{m.slug}</p>
                <p className="text-xs text-muted-foreground">{m.name}</p>
              </TableCell>
              <TableCell>
                <Badge variant={CATEGORY_VARIANT[m.category]}>
                  {m.category}
                </Badge>
              </TableCell>
              <TableCell className="font-mono text-xs">{m.upstreamModel}</TableCell>
              <TableCell className="tabular-nums">{formatCompact(m.contextWindow)}</TableCell>
              <TableCell className="tabular-nums">{m.maxOutputTokens}</TableCell>
              <TableCell className="text-xs">
                {formatIDR(m.priceInput)} <span className="text-muted-foreground">/ {formatIDR(m.priceOutput)}</span>
              </TableCell>
              <TableCell className="tabular-nums">{m.rpm}</TableCell>
              <TableCell>
                <Switch
                  checked={m.active}
                  onCheckedChange={(v) => toggle(m.id, v)}
                />
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={async () => {
                        if (
                          confirm(`Hapus model ${m.slug}? (log terkait akan di-SetNull)`)
                        ) {
                          await fetch(`/api/admin/models/${m.id}`, {
                            method: "DELETE",
                          });
                          router.refresh();
                        }
                      }}
                    >
                      Hapus
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}