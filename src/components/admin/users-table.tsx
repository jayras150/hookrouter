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
import { MoreHorizontal, UserX, UserCheck, ShieldCheck, Wallet } from "lucide-react";
import { formatIDR, formatDateTime } from "@/lib/utils";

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

export function UsersTable({ users }: { users: AdminUserRow[] }) {
  const router = useRouter();
  const [adjustId, setAdjustId] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");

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
    else alert("Gagal memperbarui user.");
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
            <TableRow key={u.id}>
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {u.status === "ACTIVE" ? (
                      <DropdownMenuItem onClick={() => callApi(u.id, { status: "SUSPENDED" })}>
                        <UserX className="mr-2 h-4 w-4" /> Suspend
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onClick={() => callApi(u.id, { status: "ACTIVE" })}>
                        <UserCheck className="mr-2 h-4 w-4" /> Unsuspend
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() =>
                        callApi(u.id, { role: u.role === "ADMIN" ? "USER" : "ADMIN" })
                      }
                    >
                      <ShieldCheck className="mr-2 h-4 w-4" /> Ubah Role
                    </DropdownMenuItem>
                    <Dialog>
                      <DialogTrigger asChild>
                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={() => setAdjustId(u.id)}>
                          <Wallet className="mr-2 h-4 w-4" /> Adjust Saldo
                        </DropdownMenuItem>
                      </DialogTrigger>
                    </Dialog>
                  </DropdownMenuContent>
                </DropdownMenu>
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
    </>
  );
}