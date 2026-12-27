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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Copy,
  Plus,
  Power,
  RefreshCw,
  Trash,
} from "lucide-react";
import { formatDateTime, formatIDR } from "@/lib/utils";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export interface ApiKeyRow {
  id: string;
  name: string;
  keyPrefix: string;
  createdAt: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
  budgetLimit: number | null;
  budgetUsed: number;
  revoked: boolean;
}

export function ApiKeysTable({ keys }: { keys: ApiKeyRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [budgetLimit, setBudgetLimit] = useState("");
  const [ipWhitelist, setIpWhitelist] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState<{
    key: string;
    name: string;
  } | null>(null);
  const [rotateId, setRotateId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function createKey() {
    setCreating(true);
    try {
      const res = await fetch("/api/v1/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          budgetLimit: budgetLimit ? Number(budgetLimit) : null,
          ipWhitelist: ipWhitelist
            ? ipWhitelist.split(",").map((s) => s.trim()).filter(Boolean)
            : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Gagal membuat key.");
        return;
      }
      setCreatedKey({ key: data.key, name: data.name });
      setOpen(false);
      setName("");
      setExpiresAt("");
      setBudgetLimit("");
      setIpWhitelist("");
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  async function revoke(id: string) {
    await fetch(`/api/v1/keys/${id}`, { method: "POST" });
    toast.success("API key di-revoke.");
    router.refresh();
  }

  async function remove() {
    if (!deleteId) return;
    const id = deleteId;
    setDeleteId(null);
    await fetch(`/api/v1/keys/${id}`, { method: "DELETE" });
    toast.success("API key dihapus.");
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Buat API Key
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Buat API Key Baru</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              <div className="space-y-1">
                <Label htmlFor="key-name">Nama</Label>
                <Input
                  id="key-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="mis. Production / Staging"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="key-expire">Kadaluarsa (opsional)</Label>
                <Input
                  id="key-expire"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="key-budget">Limit Budget per Key, IDR (opsional)</Label>
                <Input
                  id="key-budget"
                  type="number"
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  placeholder="mis. 100000"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="key-ip">IP Whitelist (opsional, pisahkan koma)</Label>
                <Input
                  id="key-ip"
                  value={ipWhitelist}
                  onChange={(e) => setIpWhitelist(e.target.value)}
                  placeholder="1.2.3.4, 5.6.7.8"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button disabled={!name.trim() || creating} onClick={createKey}>
                {creating ? "Membuat…" : "Buat"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {keys.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 py-12 text-center">
          <p className="text-sm font-medium">Belum ada API key</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Buat key pertama untuk mulai memakai gateway HookRouter.
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>Dibuat</TableHead>
              <TableHead>Kadaluarsa</TableHead>
              <TableHead>Budget</TableHead>
              <TableHead>Last Used</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {keys.map((k) => (
              <TableRow key={k.id}>
                <TableCell className="font-medium">{k.name}</TableCell>
              <TableCell className="font-mono text-xs">
                <div className="flex items-center gap-2">
                  <span>{k.keyPrefix}••••••••</span>
                </div>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatDateTime(k.createdAt)}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {k.expiresAt ? formatDateTime(k.expiresAt) : "—"}
              </TableCell>
              <TableCell className="text-xs">
                {k.budgetLimit == null
                  ? "∞"
                  : `${formatIDR(k.budgetUsed)} / ${formatIDR(k.budgetLimit)}`}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {k.lastUsedAt ? formatDateTime(k.lastUsedAt) : "—"}
              </TableCell>
              <TableCell>
                <Badge variant={k.revoked ? "destructive" : "success"}>
                  {k.revoked ? "Revoked" : "Aktif"}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex gap-1">
                  {!k.revoked ? (
                    <Button variant="ghost" size="icon" onClick={() => revoke(k.id)}>
                      <Power className="h-4 w-4 text-warning" />
                    </Button>
                  ) : null}
                  {!k.revoked ? (
                    <Button variant="ghost" size="icon" onClick={() => setRotateId(k.id)} aria-label="Rotate API key" title="Buat key baru">
                      <RefreshCw className="h-4 w-4 text-primary" />
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="icon" onClick={() => setDeleteId(k.id)}>
                    <Trash className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Secret: sekali lihat */}
      <Dialog
        open={createdKey !== null}
        onOpenChange={(o) => !o && setCreatedKey(null)}
      >
        <DialogContent>
          <DialogHeader>
          <DialogTitle>API Key Berhasil Dibuat</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Salin key ini sekarang — hanya ditampilkan sekali dan tidak dapat
            dilihat lagi.
          </p>
          <div className="flex gap-2">
            <code className="flex-1 rounded-md bg-muted px-3 py-2 font-mono text-xs break-all">
              {createdKey?.key}
            </code>
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                if (createdKey) {
                  navigator.clipboard.writeText(createdKey.key);
                  toast.success("Key disalin.");
                }
              }}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setCreatedKey(null)}>Selesai</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={deleteId !== null}
        title="Hapus API key?"
        description="Aksi ini tidak dapat dibatalkan dan key tidak akan bisa digunakan lagi."
        onCancel={() => setDeleteId(null)}
        onConfirm={remove}
      />
      <ConfirmDialog
        open={rotateId !== null}
        title="Rotate API key?"
        description="Key lama akan langsung direvoke dan key baru akan ditampilkan satu kali untuk disalin."
        confirmLabel="Rotate"
        onCancel={() => setRotateId(null)}
        onConfirm={async () => {
          if (!rotateId) return;
          const res = await fetch(`/api/v1/keys/${rotateId}/rotate`, { method: "POST" });
          const data = await res.json();
          setRotateId(null);
          if (!res.ok) {
            toast.error(data.error ?? "Gagal rotate API key.");
            return;
          }
          setCreatedKey({ key: data.key, name: data.name });
          toast.success("API key baru dibuat. Salin sekarang.");
          router.refresh();
        }}
      />
    </>
  );
}