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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserX, UserCheck, ShieldCheck, Wallet, Settings2 } from "lucide-react";
import { formatIDR, formatDateTime } from "@/lib/utils";
import { toast } from "sonner";

export interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "USER";
  status: "ACTIVE" | "SUSPENDED";
  balance: number;
  apiKeyCount: number;
  createdAt: string;
}

interface UserDetail {
  user: { id: string; name: string; email: string; role: string; status: string; balance: number; rpmLimit: number | null; tpmLimit: number | null };
  usage: { requests: number; promptTokens: number; completionTokens: number; costIdr: number };
  logs: { id: string; endpoint: string; statusCode: number; promptTokens: number; completionTokens: number }[];
}

export function UsersTable({ users }: { users: AdminUserRow[] }) {
  const router = useRouter();
  const [adjustId, setAdjustId] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [rpmLimit, setRpmLimit] = useState("");
  const [tpmLimit, setTpmLimit] = useState("");

  async function callApi(
    id: string,
    body: Record<string, unknown>
  ) {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) router.refresh();
    else toast.error("Gagal memperbarui user.");
  }

  async function openDetails(id: string) {
    const res = await fetch(`/api/admin/users/${id}/details`);
    if (!res.ok) return toast.error("Gagal memuat detail user.");
    const data = await res.json();
    setDetail(data);
    setRpmLimit(data.user.rpmLimit?.toString() ?? "");
    setTpmLimit(data.user.tpmLimit?.toString() ?? "");
    setDetailId(id);
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Saldo</TableHead>
            <TableHead>API Keys</TableHead>
            <TableHead>Dibuat</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id} className="cursor-pointer" onClick={() => openDetails(u.id)}>
              <TableCell className="font-medium">{u.name}</TableCell>
              <TableCell className="text-muted-foreground">{u.email}</TableCell>
              <TableCell>
                <Badge variant={u.role === "ADMIN" ? "info" : "secondary"}>
                  {u.role}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={u.status === "ACTIVE" ? "success" : "destructive"}>
                  {u.status === "ACTIVE" ? "Aktif" : "Suspend"}
                </Badge>
              </TableCell>
              <TableCell className="tabular-nums">{formatIDR(u.balance)}</TableCell>
              <TableCell>{u.apiKeyCount}</TableCell>
              <TableCell className="text-muted-foreground">
                {formatDateTime(u.createdAt)}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap justify-end gap-1">
                  <Button variant="outline" size="sm" onClick={() => openDetails(u.id)} title="Detail & setting">
                    <Settings2 className="mr-1 h-3.5 w-3.5" /> Detail
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => callApi(u.id, { status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })} title={u.status === "ACTIVE" ? "Suspend user" : "Aktifkan user"}>
                    {u.status === "ACTIVE" ? <UserX className="mr-1 h-3.5 w-3.5" /> : <UserCheck className="mr-1 h-3.5 w-3.5" />}
                    {u.status === "ACTIVE" ? "Suspend" : "Aktifkan"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => callApi(u.id, { role: u.role === "ADMIN" ? "USER" : "ADMIN" })} title="Ubah role">
                    <ShieldCheck className="mr-1 h-3.5 w-3.5" /> {u.role === "ADMIN" ? "Jadikan User" : "Jadikan Admin"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setAdjustId(u.id)} title="Adjust saldo">
                    <Wallet className="mr-1 h-3.5 w-3.5" /> Saldo
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog
        open={adjustId !== null}
        onOpenChange={(o) => !o && setAdjustId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Saldo</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="amount">
              Jumlah (IDR, gunakan minus untuk mengurangi)
            </Label>
            <Input
              id="amount"
              type="number"
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(e.target.value)}
              placeholder="mis. 100000"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAdjustId(null)}
            >
              Batal
            </Button>
            <Button
              disabled={!adjustId || !Number(adjustAmount)}
              onClick={async () => {
                if (adjustId) {
                  await callApi(adjustId, { balanceAdjust: Number(adjustAmount) });
                  setAdjustId(null);
                  setAdjustAmount("");
                }
              }}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={detailId !== null} onOpenChange={(open) => !open && setDetailId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Detail &amp; Setting User</DialogTitle></DialogHeader>
          {detail ? <div className="space-y-5">
            <div><p className="font-semibold">{detail.user.name}</p><p className="text-sm text-muted-foreground">{detail.user.email}</p></div>
            <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Saldo</p><p className="font-semibold">{formatIDR(detail.user.balance)}</p></div><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Token input</p><p className="font-semibold">{detail.usage.promptTokens.toLocaleString("id-ID")}</p></div><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Token output</p><p className="font-semibold">{detail.usage.completionTokens.toLocaleString("id-ID")}</p></div></div>
            <div className="grid gap-3 sm:grid-cols-2"><div><Label>RPM per user</Label><Input type="number" value={rpmLimit} onChange={(e) => setRpmLimit(e.target.value)} placeholder="Default model" /></div><div><Label>TPM per user</Label><Input type="number" value={tpmLimit} onChange={(e) => setTpmLimit(e.target.value)} placeholder="Default model" /></div></div>
            <Button onClick={async () => { if (detailId) { await callApi(detailId, { rpmLimit: rpmLimit ? Number(rpmLimit) : null, tpmLimit: tpmLimit ? Number(tpmLimit) : null }); setDetailId(null); } }}>Simpan Setting</Button>
            <div><p className="mb-2 text-sm font-semibold">Log terbaru</p><div className="max-h-48 space-y-2 overflow-auto">{detail.logs.map((log) => <div key={log.id} className="flex justify-between rounded border p-2 text-xs"><span>{log.endpoint}</span><span>{log.statusCode} · {log.promptTokens + log.completionTokens} token</span></div>)}</div></div>
          </div> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}