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
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface UpstreamKeyRow {
  id: string;
  provider: "SOLAR_MINI_4" | "SOLAR_PRO_4";
  label: string | null;
  upstreamModel: string | null;
  active: boolean;
  quotaLimit: string | null;
  usedQuota: string;
  rateLimitPerMinute: number | null;
  maxUsageUsdPerDay: number | null;
  usageUsdToday: number;
  failCount: number;
  lastFailedAt: string | null;
}

export function UpstreamKeysTable({ keys }: { keys: UpstreamKeyRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState<"SOLAR_MINI_4" | "SOLAR_PRO_4">("SOLAR_MINI_4");
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [upstreamModel, setUpstreamModel] = useState("");
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [quotaLimit, setQuotaLimit] = useState("");
  const [rateLimitPerMinute, setRateLimitPerMinute] = useState("");
  const [maxUsageUsdPerDay, setMaxUsageUsdPerDay] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editKey, setEditKey] = useState<UpstreamKeyRow | null>(null);
  const [editForm, setEditForm] = useState({ label: "", quotaLimit: "", rateLimitPerMinute: "", maxUsageUsdPerDay: "", active: true });
  const [selected, setSelected] = useState<string[]>([]);
  const allSelected = keys.length > 0 && selected.length === keys.length;

  function toggleSelected(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function toggleAll() {
    setSelected(allSelected ? [] : keys.map((key) => key.id));
  }

  async function removeSelected() {
    await Promise.all(selected.map((id) => fetch(`/api/admin/upstream-keys/${id}`, { method: "DELETE" })));
    toast.success(`${selected.length} upstream key dihapus.`);
    setSelected([]);
    router.refresh();
  }

  async function create() {
    const res = await fetch("/api/admin/upstream-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider,
        label: label || null,
        apiKey,
        quotaLimit: quotaLimit ? Number(quotaLimit) : null,
        rateLimitPerMinute: rateLimitPerMinute ? Number(rateLimitPerMinute) : null,
        maxUsageUsdPerDay: maxUsageUsdPerDay ? Number(maxUsageUsdPerDay) : null,
      }),
    });
    if (res.ok) {
      setOpen(false);
      setApiKey("");
      setUpstreamModel("");
      setLabel("");
      setQuotaLimit("");
      setRateLimitPerMinute("");
      setMaxUsageUsdPerDay("");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Gagal menambah key.");
    }
  }

  async function toggle(id: string, active: boolean) {
    await fetch(`/api/admin/upstream-keys/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    router.refresh();
  }

  async function remove(id: string) {
    setDeleteId(id);
  }

  function openEdit(key: UpstreamKeyRow) {
    setEditKey(key);
    setEditForm({ label: key.label ?? "", quotaLimit: key.quotaLimit ?? "", rateLimitPerMinute: key.rateLimitPerMinute?.toString() ?? "", maxUsageUsdPerDay: key.maxUsageUsdPerDay?.toString() ?? "", active: key.active });
    setUpstreamModel(key.upstreamModel ?? "");
  }

  async function saveEdit() {
    if (!editKey) return;
    const res = await fetch(`/api/admin/upstream-keys/${editKey.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: editForm.label || null, upstreamModel: upstreamModel || null, quotaLimit: editForm.quotaLimit ? Number(editForm.quotaLimit) : null, rateLimitPerMinute: editForm.rateLimitPerMinute ? Number(editForm.rateLimitPerMinute) : null, maxUsageUsdPerDay: editForm.maxUsageUsdPerDay ? Number(editForm.maxUsageUsdPerDay) : null, active: editForm.active }),
    });
    if (!res.ok) { toast.error("Gagal mengubah upstream key."); return; }
    toast.success("Upstream key diperbarui.");
    setEditKey(null);
    router.refresh();
  }

  async function fetchModels() {
    setLoadingModels(true);
    try {
      const response = await fetch("/api/admin/upstream-keys/models", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey }) });
      const data = await response.json();
      if (!response.ok) { toast.error(data.error ?? "Gagal mengambil model."); return; }
      setAvailableModels(data.models ?? []);
      if (!upstreamModel && data.models?.[0]) setUpstreamModel(data.models[0]);
    } finally { setLoadingModels(false); }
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
              <Plus className="mr-2 h-4 w-4" /> Tambah Upstream Key
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tambah Upstream API Key</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              <div className="space-y-1">
                <Label>Provider</Label>
                <p className="text-sm">Upstage</p>
              </div>
              <div className="space-y-1">
                <Label>Key pool model</Label>
                <Select value={provider} onValueChange={(value) => setProvider(value as "SOLAR_MINI_4" | "SOLAR_PRO_4")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent className="z-[110]"><SelectItem value="SOLAR_MINI_4">solar-mini-4</SelectItem><SelectItem value="SOLAR_PRO_4">solar-pro-4</SelectItem></SelectContent></Select>
              </div>
              <div className="space-y-1">
                <Label>Label (opsional)</Label>
                <Input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="mis. mini-kunci-prod"
                />
              </div>
              <div className="space-y-1">
                <Label>API Key Upstage</Label>
                <Input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="up_xxxxxxxx"
                />
              </div>
              <div className="space-y-1">
                <Label>Model upstream</Label>
                <div className="flex gap-2"><Input className="min-w-0 flex-1" value={upstreamModel} onChange={(e) => setUpstreamModel(e.target.value)} placeholder="solar-mini-4" /><Button type="button" variant="outline" disabled={!apiKey.trim() || loadingModels} onClick={fetchModels}>{loadingModels ? "…" : "Ambil model"}</Button></div>
                {availableModels.length > 0 ? <Select value={upstreamModel} onValueChange={setUpstreamModel}><SelectTrigger className="mt-2"><SelectValue placeholder="Pilih hasil endpoint" /></SelectTrigger><SelectContent className="z-[110]">{availableModels.map((model) => <SelectItem key={model} value={model}>{model}</SelectItem>)}</SelectContent></Select> : null}
                <p className="text-xs text-muted-foreground">Model diambil dari endpoint Upstage. Jika endpoint tidak tersedia, isi model secara manual.</p>
              </div>
              <div className="space-y-1">
                <Label>Kuota token bulanan (opsional)</Label>
                <Input
                  type="number"
                  value={quotaLimit}
                  onChange={(e) => setQuotaLimit(e.target.value)}
                  placeholder="100000000"
                />
              </div>
              <div className="space-y-1">
                <Label>Rate limit (request/menit, opsional)</Label>
                <Input type="number" min={1} value={rateLimitPerMinute} onChange={(e) => setRateLimitPerMinute(e.target.value)} placeholder="60" />
              </div>
              <div className="space-y-1">
                <Label>Max usage per hari (USD, opsional)</Label>
                <Input type="number" min={0} step="0.01" value={maxUsageUsdPerDay} onChange={(e) => setMaxUsageUsdPerDay(e.target.value)} placeholder="10.00" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button disabled={!apiKey.trim()} onClick={create}>
                Simpan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10"><Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Pilih semua upstream key" /></TableHead>
            <TableHead>Provider</TableHead>
            <TableHead>Key pool model</TableHead>
            <TableHead>Label</TableHead>
            <TableHead>Kuota</TableHead>
            <TableHead>Rate/min</TableHead>
            <TableHead>Usage USD/hari</TableHead>
            <TableHead>Terpakai</TableHead>
            <TableHead>Gagal</TableHead>
            <TableHead>Last Failed</TableHead>
            <TableHead>Aktif</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {keys.map((k) => (
            <TableRow key={k.id}>
              <TableCell><Checkbox checked={selected.includes(k.id)} onCheckedChange={() => toggleSelected(k.id)} aria-label={`Pilih ${k.label ?? k.id}`} /></TableCell>
              <TableCell>Upstage</TableCell>
              <TableCell>
                <Badge variant={k.provider === "SOLAR_PRO_4" ? "info" : "secondary"}>
                  {k.provider === "SOLAR_PRO_4" ? "solar-pro-4" : "solar-mini-4"}
                </Badge>
              </TableCell>
              <TableCell>{k.label ?? "—"}</TableCell>
              <TableCell className="font-mono text-xs">{k.quotaLimit ?? "∞"}</TableCell>
              <TableCell className="font-mono text-xs">{k.rateLimitPerMinute ?? "∞"}</TableCell>
              <TableCell className="font-mono text-xs">{k.maxUsageUsdPerDay == null ? "∞" : `$${k.usageUsdToday.toFixed(2)} / $${k.maxUsageUsdPerDay.toFixed(2)}`}</TableCell>
              <TableCell className="font-mono text-xs">{k.usedQuota}</TableCell>
              <TableCell>
                <Badge variant={k.failCount > 0 ? "warning" : "success"}>
                  {k.failCount}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {k.lastFailedAt ? formatDateTime(k.lastFailedAt) : "—"}
              </TableCell>
              <TableCell>
                <Switch checked={k.active} onCheckedChange={(v) => toggle(k.id, v)} />
              </TableCell>
              <TableCell>
                  <Button variant="outline" size="sm" onClick={() => openEdit(k)}>
                    Edit
                  </Button>
                  <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => remove(k.id)}
                >
                  Hapus
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {keys.length === 0 ? <div className="mt-6 rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 py-12 text-center text-sm text-muted-foreground">Belum ada upstream key. Klik <span className="font-semibold text-foreground">Tambah Upstream Key</span> untuk menambahkan key pertama.</div> : null}
      <ConfirmDialog open={deleteId !== null} title="Hapus upstream key?" description={deleteId === "bulk" ? `Hapus ${selected.length} key yang dipilih?` : "Key ini akan dihapus dari pool upstream."} onCancel={() => setDeleteId(null)} onConfirm={async () => { if (deleteId === "bulk") await removeSelected(); else if (deleteId) { await fetch(`/api/admin/upstream-keys/${deleteId}`, { method: "DELETE" }); router.refresh(); } setDeleteId(null); }} />
      <Dialog open={editKey !== null} onOpenChange={(open) => !open && setEditKey(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Upstream Key</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div><Label>Label</Label><Input value={editForm.label} onChange={(e) => setEditForm({ ...editForm, label: e.target.value })} /></div>
            <div><Label>Model upstream</Label><Input value={upstreamModel} onChange={(e) => setUpstreamModel(e.target.value)} placeholder="solar-mini-4" /></div>
            <div><Label>Kuota token bulanan</Label><Input type="number" value={editForm.quotaLimit} onChange={(e) => setEditForm({ ...editForm, quotaLimit: e.target.value })} placeholder="Kosong = unlimited" /></div>
            <div><Label>Rate limit request/menit</Label><Input type="number" min={1} value={editForm.rateLimitPerMinute} onChange={(e) => setEditForm({ ...editForm, rateLimitPerMinute: e.target.value })} placeholder="Kosong = unlimited" /></div>
            <div><Label>Max usage USD/hari</Label><Input type="number" min={0} step="0.01" value={editForm.maxUsageUsdPerDay} onChange={(e) => setEditForm({ ...editForm, maxUsageUsdPerDay: e.target.value })} placeholder="Kosong = unlimited" /></div>
            <div className="flex items-center justify-between rounded-lg border p-3"><Label>Aktif</Label><Switch checked={editForm.active} onCheckedChange={(active) => setEditForm({ ...editForm, active })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setEditKey(null)}>Batal</Button><Button onClick={saveEdit}>Simpan</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}