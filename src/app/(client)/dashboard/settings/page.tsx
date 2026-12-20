"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { UserProfile } from "@clerk/nextjs";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { Bell, Shield } from "lucide-react";

interface AlertSettings {
  lowBalanceThreshold: number;
  usagePercentThreshold: number;
  alertEmailEnabled: boolean;
}

interface MeUser {
  id: string;
  name: string;
  email: string;
  balance: number;
  autoRecharge: boolean;
  alertSetting: AlertSettings | null;
}

export default function SettingsPage() {
  const { isLoaded } = useUser();
  const [me, setMe] = useState<MeUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [threshold, setThreshold] = useState("50000");
  const [percent, setPercent] = useState("80");
  const [emailEnabled, setEmailEnabled] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/billing/me");
      if (!res.ok) throw new Error("Gagal memuat profil.");
      const data = (await res.json()) as { user: MeUser };
      setMe(data.user);
      setThreshold(String(data.user.alertSetting?.lowBalanceThreshold ?? 50000));
      setPercent(String(data.user.alertSetting?.usagePercentThreshold ?? 80));
      setEmailEnabled(data.user.alertSetting?.alertEmailEnabled ?? true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading || !isLoaded) return <LoadingState rows={4} />;
  if (error) return <ErrorState description={error} onRetry={load} />;
  if (!me) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Pengaturan</h1>
        <p className="text-muted-foreground">
          Kelola profil, keamanan akun, dan notifikasi.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profil</CardTitle>
            <CardDescription>Kelola informasi akun Clerk Anda</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <Label>Nama</Label>
              <Input value={me.name} disabled />
            </div>
            <div className="mt-3 space-y-1">
              <Label>Email</Label>
              <Input value={me.email} disabled />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Untuk mengubah nama/email, gunakan halaman akun Clerk di bawah.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifikasi &amp; Alert</CardTitle>
            <CardDescription>
              Terima peringatan saat saldo menipis atau penggunaan mendekati batas.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Peringatan saldo di bawah (IDR)</Label>
              <Input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Peringatan penggunaan di atas (%)</Label>
              <Input
                type="number"
                min={1}
                max={100}
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Bell className="h-4 w-4" /> Kirim peringatan email
              </Label>
              <Switch
                checked={emailEnabled}
                onCheckedChange={setEmailEnabled}
              />
            </div>
            <Button
              onClick={async () => {
                const res = await fetch("/api/v1/alerts", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    lowBalanceThreshold: Number(threshold) || 0,
                    usagePercentThreshold: Number(percent) || 80,
                    alertEmailEnabled: emailEnabled,
                  }),
                });
                if (res.ok) toast.success("Pengaturan notifikasi disimpan.");
                else toast.error("Gagal menyimpan pengaturan.");
              }}
            >
              Simpan Pengaturan
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4" /> Keamanan Akun (Clerk)
          </CardTitle>
          <CardDescription>
            Ubah password, aktifkan 2FA, dan kelola sesi dari panel Clerk.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserProfile routing="hash" />
        </CardContent>
      </Card>
    </div>
  );
}