import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatIDR, formatCompact } from "@/lib/utils";
import { Check, ArrowRight } from "lucide-react";
import { LandingNav } from "@/components/landing-nav";
import { SiteFooter } from "@/components/site-footer";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const models = await prisma.modelAlias.findMany({
    where: { active: true },
    orderBy: { priceInput: "asc" },
  });

  const tiers = [
    {
      name: "Starter",
      price: "Pay-as-you-go",
      desc: "Untuk mencoba dan proyek kecil",
      features: ["Akses semua model publik", "Billing per token (IDR)", "Dashboard & logs", "Dukungan email"],
      cta: "Daftar Gratis",
      href: "/sign-up",
      highlight: false,
    },
    {
      name: "Pro",
      price: "Paket kredit",
      desc: "Untuk tim dan produksi",
      features: ["Semua fitur Starter", "Priority proxy pool", "Export CSV & invoice", "Top-up via Midtrans"],
      cta: "Mulai Pro",
      href: "/sign-up",
      highlight: true,
    },
  ];

  return (
    <main className="min-h-screen">
      <LandingNav />

      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="text-center">
          <h1 className="text-4xl font-semibold tracking-tight">Pricing</h1>
          <p className="mt-2 text-muted-foreground">
            Transparan, pay-as-you-go. Harga per 1 juta token dalam Rupiah (IDR).
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {tiers.map((t) => (
            <Card
              key={t.name}
              className={t.highlight ? "border-primary shadow-lg" : ""}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{t.name}</CardTitle>
                  {t.highlight ? <Badge>Populer</Badge> : null}
                </div>
                <p className="text-2xl font-semibold">{t.price}</p>
                <p className="text-sm text-muted-foreground">{t.desc}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                {t.features.map((f) => (
                  <p key={f} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary" /> {f}
                  </p>
                ))}
                <Link href={t.href} className="block">
                  <Button className="w-full" variant={t.highlight ? "default" : "outline"}>
                    {t.cta}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <h2 className="mt-16 text-2xl font-semibold">Tabel Harga Model</h2>
        <Card className="mt-4">
          <CardContent className="pt-6">
            {models.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada model.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Model</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Context</TableHead>
                    <TableHead>Input / 1M</TableHead>
                    <TableHead>Output / 1M</TableHead>
                    <TableHead>RPM</TableHead>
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
                        <Badge variant="outline">{m.category}</Badge>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatCompact(m.contextWindow)}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatIDR(Number(m.priceInput))}</TableCell>
                                            <TableCell className="tabular-nums">{formatIDR(Number(m.priceOutput))}</TableCell>
                      <TableCell className="tabular-nums">{m.rpm}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <SiteFooter />
    </main>
  );
}