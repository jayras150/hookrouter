import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIDR, formatCompact } from "@/lib/utils";
import { BorderBeam } from "@/components/magicui/border-beam";
import { BlurFade } from "@/components/magicui/blur-fade";
import { Marquee } from "@/components/magicui/marquee";
import {
  ShieldCheck,
  Globe,
  KeyRound,
  BarChart3,
  ArrowRight,
  Zap,
  Boxes,
  Wallet,
} from "lucide-react";

export const dynamic = "force-dynamic";

const CATEGORY_VARIANT = {
  CHAT: "default",
  VISION: "info",
  EMBEDDING: "warning",
} as const;

export default async function LandingPage() {
  const models = await prisma.modelAlias.findMany({
    where: { active: true },
    orderBy: { slug: "asc" },
    take: 12,
  });

  const features = [
    {
      icon: ShieldCheck,
      title: "Proxy Pool Fail-Closed",
      desc: "Semua outbound wajib lewat proxy healthy. Tanpa proxy sehat, request ditolak — tidak pernah bocor IP server.",
    },
    {
      icon: KeyRound,
      title: "Model Masking",
      desc: "Satu key pool multi-API key dengan failover otomatis pada 429/5xx dan masking nama model publik.",
    },
    {
      icon: Globe,
      title: "OpenAI & Anthropic Compatible",
      desc: "Cocok untuk SDK OpenAI dan Anthropic — gateway menangani konversi format secara otomatis.",
    },
    {
      icon: BarChart3,
      title: "Usage & Billing Real-time",
      desc: "Pantau token, biaya, dan saldo langsung dari dashboard. Top-up kredit via Midtrans.",
    },
  ];

  return (
    <main className="min-h-screen">
      {/* Nav */}
      <nav className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <span className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Zap className="h-4 w-4" />
            </span>
            HookRouter
          </span>
          <div className="flex items-center gap-2">
            <Link href="/pricing">
              <Button variant="ghost">Pricing</Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="outline">Masuk</Button>
            </Link>
            <Link href="/sign-up">
              <Button>Daftar</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          <BlurFade delay={100}>
            <Badge className="mb-4 px-3 py-1" variant="secondary">
              AI Gateway · Model Masking · Multi-tenant
            </Badge>
            <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
              Satu API key untuk semua model AI
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              Akses model AI melalui proxy pool aman, billing pay-as-you-go, dan
              dashboard lengkap. Kompatibel dengan SDK OpenAI &amp; Anthropic.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/sign-up">
                <Button size="lg">
                  Mulai Gratis <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline">
                  Lihat Pricing
                </Button>
              </Link>
            </div>
          </BlurFade>
        </div>
        <BorderBeam size={250} duration={12} />
      </section>

      {/* Marquee kompatibilitas */}
      <section className="border-y bg-muted/30 py-6">
        <Marquee className="gap-8">
          {["OpenAI SDK", "Anthropic SDK", "LangChain", "Vercel AI SDK", "OpenAI-compatible", "curl", "Requests", "OpenAI Node"].map((t) => (
            <span key={t} className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Boxes className="h-4 w-4" /> {t}
            </span>
          ))}
        </Marquee>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-semibold">
          Dibangun untuk produksi
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <BlurFade key={f.title} delay={i * 80}>
              <div className="h-full rounded-xl border p-5">
                <f.icon className="mb-3 h-6 w-6 text-primary" />
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            </BlurFade>
          ))}
        </div>
      </section>

      {/* Model catalog ringkas */}
      <section className="border-t bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Model Tersedia</h2>
            <Link href="/pricing">
              <Button variant="ghost">
                Lihat semua <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {models.map((m) => (
              <div key={m.id} className="rounded-xl border bg-card p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-mono text-sm font-medium">{m.slug}</p>
                    <p className="text-xs text-muted-foreground">{m.name}</p>
                  </div>
                  <Badge variant={CATEGORY_VARIANT[m.category]}>{m.category}</Badge>
                </div>
                <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="tabular-nums">
                    {formatCompact(m.contextWindow)} ctx
                  </span>
                                  <span>{formatIDR(Number(m.priceInput))}/1M in</span>
                                  <span>{formatIDR(Number(m.priceOutput))}/1M out</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-4 py-16 text-center">
        <Wallet className="mx-auto mb-4 h-8 w-8 text-primary" />
        <h2 className="text-3xl font-semibold">Siap mencoba HookRouter?</h2>
        <p className="mt-2 text-muted-foreground">
          Daftar gratis, buat API key, dan mulai request dalam hitungan menit.
        </p>
        <Link href="/sign-up" className="mt-6 inline-block">
          <Button size="lg">
            Daftar Sekarang <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} HookRouter — AI Proxy &amp; Model Masking Gateway
      </footer>
    </main>
  );
}