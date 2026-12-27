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
import { Loader2, Plus } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/utils";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Checkbox } from "@/components/ui/checkbox";

export interface ProxyRow {
  id: string;
  protocol: "HTTP" | "HTTPS" | "SOCKS5" | "SOCKS5H";
  safeUrl: string;
  status: "UNKNOWN" | "HEALTHY" | "DEGRADED" | "DEAD";
  latencyMs: number | null;
  lastCheckedAt: string | null;
  failCount: number;
  consecutiveFailures: number;
  cooldownUntil: string | null;
  active: boolean;
  successCount: number;
  lastError: string | null;
}

const STATUS_VARIANT = {
  HEALTHY: "success",
  DEGRADED: "warning",
  DEAD: "destructive",
  UNKNOWN: "secondary",
} as const;

export function ProxiesTable({ proxies }: { proxies: ProxyRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bulk, setBulk] = useState("");
  const [testing, setTesting] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const allSelected = proxies.length > 0 && selected.length === proxies.length;

  function toggleSelected(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function toggleAll() {
    setSelected(allSelected ? [] : proxies.map((proxy) => proxy.id));
  }

  async function removeSelected() {
    await Promise.all(selected.map((id) => fetch(`/api/admin/proxies/${id}`, { method: "DELETE" })));
    toast.success(`${selected.length} proxy dihapus.`);
    setSelected([]);
    router.refresh();
  }

  async function importProxies() {
    const urls = bulk.split("\n").map((s) => s.trim()).filter(Boolean);
    if (urls.length === 0) {
      toast.error("Masukkan minimal 1 URL proxy.");
      return;
    }
    const res = await fetch("/api/admin/proxies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ urls }),
    });
    const data = await res.json().catch(() => ({}));
    toast.info(
      data.errors?.length
        ? `Berhasil ${data.created ?? 0}, gagal ${data.errors.length}: ${data.errors[0]?.error}`
        : `Berhasil menambahkan ${data.created ?? urls.length} proxy.`
    );
    setOpen(false);
    setBulk("");
    router.refresh();
  }

  async function testAll() {
    setTesting(true);
    try {
      await fetch("/api/admin/proxies/test-now", { method: "POST" });
      router.refresh();
    } finally {
      setTesting(false);
    }
  }

  async function toggle(id: string, active: boolean) {
    await fetch(`/api/admin/proxies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    router.refresh();
  }

  async function remove(id: string) {
    setDeleteId(id);
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap justify-between gap-2">
        <Button variant="destructive" disabled={selected.length === 0} onClick={() => setDeleteId("bulk")}>
          Hapus terpilih ({selected.length})
        </Button>
        <Button variant="outline" onClick={testAll} disabled={testing}>
          {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Test Health Now
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Import Proxy
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Import Proxy (Bulk)</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Satu URL per baris. Dukung 4 format:
            </p>
            <Textarea
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
              rows={8}
              placeholder={
                "http://user:pass@host:port\nhttps://user:pass@host:port\nsocks5://user:pass@host:port\nsocks5h://user:pass@host:port"
              }
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button onClick={importProxies} disabled={!bulk.trim()}>
                Import ({bulk.split("\n").filter((s) => s.trim()).length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10"><Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Pilih semua proxy" /></TableHead>
            <TableHead>Protokol</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Latency</TableHead>
            <TableHead>Last Check</TableHead>
            <TableHead>Gagal</TableHead>
            <TableHead>Sukses</TableHead>
            <TableHead>Aktif</TableHead>
            <TableHead className="w-20" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {proxies.map((p) => (
            <TableRow key={p.id}>
              <TableCell><Checkbox checked={selected.includes(p.id)} onCheckedChange={() => toggleSelected(p.id)} aria-label={`Pilih ${p.safeUrl}`} /></TableCell>
              <TableCell>
                <Badge variant="outline">{p.protocol}</Badge>
              </TableCell>
              <TableCell className="max-w-[200px] truncate font-mono text-xs">
                {p.safeUrl}
              </TableCell>
              <TableCell>
                <Badge variant={STATUS_VARIANT[p.status]}>{p.status}</Badge>
              </TableCell>
              <TableCell className="tabular-nums">
                {p.latencyMs == null ? "—" : `${p.latencyMs}ms`}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {p.lastCheckedAt ? formatDateTime(p.lastCheckedAt) : "—"}
              </TableCell>
              <TableCell className="tabular-nums">{p.failCount}</TableCell>
              <TableCell className="tabular-nums">{p.successCount}</TableCell>
              <TableCell>
                <Switch checked={p.active} onCheckedChange={(v) => toggle(p.id, v)} />
              </TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => remove(p.id)}
                >
                  Hapus
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {proxies.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 py-12 text-center text-sm text-muted-foreground">
          Belum ada proxy. Klik <span className="font-semibold text-foreground">Import Proxy</span> untuk menambahkan proxy pertama.
        </div>
      ) : null}
      <ConfirmDialog open={deleteId !== null} title="Hapus proxy?" description={deleteId === "bulk" ? `Hapus ${selected.length} proxy yang dipilih?` : "Proxy ini akan dihapus dari pool."} onCancel={() => setDeleteId(null)} onConfirm={async () => { if (deleteId === "bulk") await removeSelected(); else if (deleteId) { await fetch(`/api/admin/proxies/${deleteId}`, { method: "DELETE" }); router.refresh(); } setDeleteId(null); }} />
    </>
  );
}