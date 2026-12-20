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

export interface UpstreamKeyRow {
  id: string;
  provider: "SOLAR_MINI_4" | "SOLAR_PRO_4";
  label: string | null;
  active: boolean;
  quotaLimit: string | null;
  usedQuota: string;
  failCount: number;
  lastFailedAt: string | null;
}

export function UpstreamKeysTable({ keys }: { keys: UpstreamKeyRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState<"SOLAR_MINI_4" | "SOLAR_PRO_4">("SOLAR_MINI_4");
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [quotaLimit, setQuotaLimit] = useState("");

  async function create() {
    const res = await fetch("/api/admin/upstream-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider,
        label: label || null,
        apiKey,
        quotaLimit: quotaLimit ? Number(quotaLimit) : null,
      }),
    });
    if (res.ok) {
      setOpen(false);
      setApiKey("");
      setLabel("");
      setQuotaLimit("");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error ?? "Gagal menambah key.");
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
    if (!confirm("Hapus upstream key ini?")) return;
    await fetch(`/api/admin/upstream-keys/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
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
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                  value={provider}
                  onChange={(e) =>
                    setProvider(e.target.value as "SOLAR_MINI_4" | "SOLAR_PRO_4")
                  }
                >
                  <option value="SOLAR_MINI_4">solar-mini-4</option>
                  <option value="SOLAR_PRO_4">solar-pro-4</option>
                </select>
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
                <Label>Kuota token bulanan (opsional)</Label>
                <Input
                  type="number"
                  value={quotaLimit}
                  onChange={(e) => setQuotaLimit(e.target.value)}
                  placeholder="100000000"
                />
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
            <TableHead>Provider</TableHead>
            <TableHead>Label</TableHead>
            <TableHead>Kuota</TableHead>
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
              <TableCell>
                <Badge variant={k.provider === "SOLAR_PRO_4" ? "info" : "secondary"}>
                  {k.provider === "SOLAR_PRO_4" ? "solar-pro-4" : "solar-mini-4"}
                </Badge>
              </TableCell>
              <TableCell>{k.label ?? "—"}</TableCell>
              <TableCell className="font-mono text-xs">{k.quotaLimit ?? "∞"}</TableCell>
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
    </>
  );
}