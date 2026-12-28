import { prisma } from "@/lib/prisma";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIDR, formatCompact } from "@/lib/utils";
import { BlurFade } from "@/components/magicui/blur-fade";
import { Marquee } from "@/components/magicui/marquee";
import { OrbitingCircles } from "@/components/magicui/orbiting-circles";
import { SparklesText } from "@/components/magicui/sparkles-text";
import { ShimmerButton } from "@/components/magicui/shimmer-button";
import { ShinyButton } from "@/components/magicui/shiny-button";
import { BorderBeam } from "@/components/magicui/border-beam";
import { MagicCard } from "@/components/magicui/magic-card";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { LandingNav } from "@/components/landing-nav";
import { SiteFooter } from "@/components/site-footer";
import {
  ShieldCheck,
  Globe,
  KeyRound,
  BarChart3,
  ArrowRight,
  Wallet,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

const CATEGORY_VARIANT: Record<string, "default" | "info" | "warning"> = {
  CHAT: "default",
  VISION: "info",
  EMBEDDING: "warning",
};

const providers = [
  { name: "OpenAI", label: "GPT models", logo: "/providers/openai.svg", color: "from-emerald-500 to-teal-500" },
  { name: "Anthropic", label: "Claude models", logo: "/providers/anthropic.svg", color: "from-orange-500 to-rose-500" },
  { name: "Google Gemini", label: "Gemini models", logo: "/providers/deepmind-color.svg", color: "from-blue-500 to-violet-500" },
  { name: "DeepSeek", label: "DeepSeek models", logo: "/providers/deepseek-color.svg", color: "from-cyan-500 to-blue-500" },
  { name: "GLM", label: "智谱 GLM models", logo: "/providers/zhipu-color.svg", color: "from-indigo-500 to-purple-500" },
  { name: "MiniMax", label: "MiniMax models", logo: "/providers/minimax-color.svg", color: "from-fuchsia-500 to-pink-500" },
  { name: "Upstage", label: "Solar models", logo: "/providers/upstage-color.svg", color: "from-sky-500 to-indigo-500" },
  { name: "Mistral AI", label: "Mistral models", logo: "/providers/mistral-color.svg", color: "from-amber-500 to-orange-500" },
];

const globeProviders = [...providers, ...providers];

export default async function LandingPage() {
  const models = await prisma.modelAlias.findMany({
    where: { active: true },
    orderBy: { slug: "asc" },
    take: 12,
  });

  return <LandingContent models={models} features={[
    { icon: ShieldCheck, title: "Proxy Pool Fail-Closed", desc: "Semua outbound wajib lewat proxy healthy. Tanpa proxy sehat, request ditolak — tidak pernah bocor IP server." },
    { icon: KeyRound, title: "Routing Cerdas", desc: "Satu key pool dengan failover otomatis pada 429/5xx dan pengelolaan model yang konsisten." },
    { icon: Globe, title: "OpenAI & Anthropic Compatible", desc: "Cocok untuk SDK OpenAI dan Anthropic — gateway menangani konversi format secara otomatis." },
    { icon: BarChart3, title: "Usage & Billing Real-time", desc: "Pantau token, biaya, dan saldo langsung dari dashboard. Top-up kredit via Midtrans." },
  ]} />;
}

type LandingFeature = { icon: typeof ShieldCheck; title: string; desc: string };

function LandingContent({ models, features }: { models: Awaited<ReturnType<typeof prisma.modelAlias.findMany>>; features: LandingFeature[] }) {
  return (
    <main className="min-h-screen overflow-hidden bg-background">
      {/* Nav */}
      <LandingNav />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute left-1/2 top-0 h-[34rem] w-[54rem] -translate-x-1/2 rounded-full bg-[#d62839]/10 blur-3xl dark:bg-[#d62839]/20" />
        <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
          <div className="absolute left-1/2 top-[48%] h-[25rem] w-[25rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d62839]/20" />
          <div className="absolute left-1/2 top-[48%] h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
          <div className="absolute left-1/2 top-[48%] h-[43rem] w-[43rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5" />
          <div className="absolute left-1/2 top-[48%] z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-3xl border border-[#d62839]/20 bg-background/60 p-3 shadow-2xl backdrop-blur-sm"><Image src="/hookrouter.png" alt="" width={72} height={22} className="h-auto w-full object-contain" /></div>
          <div className="absolute left-1/2 top-[48%] z-20"><OrbitingCircles radius={170} iconSize={34} speed={0.6}>{globeProviders.slice(0, 8).map((provider, index) => <Image key={`${provider.name}-${index}`} src={provider.logo} alt={`${provider.name} logo`} width={34} height={34} className="h-full w-full object-contain" />)}</OrbitingCircles><OrbitingCircles radius={230} iconSize={32} speed={0.45} reverse>{globeProviders.slice(8).map((provider, index) => <Image key={`${provider.name}-${index + 8}`} src={provider.logo} alt={`${provider.name} logo`} width={32} height={32} className="h-full w-full object-contain" />)}</OrbitingCircles></div>
        </div>
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 text-center sm:px-6 sm:pt-28 lg:px-8">
          <BlurFade delay={100}>
            <Badge className="mb-6 rounded-full border-[#f5a623]/30 bg-[#f5a623]/10 px-4 py-1.5 text-[#b45309] dark:text-[#ffd48b]" variant="outline">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" /> AI infrastructure untuk tim modern
            </Badge>
            <h1 className="mx-auto max-w-5xl text-5xl font-semibold tracking-[-0.04em] sm:text-7xl lg:text-8xl">
              Satu gateway.<br />
              <SparklesText colors={{ first: "#f5a623", second: "#d62839" }}>
                <span className="bg-gradient-to-r from-[#d62839] via-[#f5a623] to-[#00695c] bg-clip-text text-transparent">
                  Semua model AI.
                </span>
              </SparklesText>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Akses model AI melalui proxy pool aman, billing pay-as-you-go, dan
              dashboard lengkap. Kompatibel dengan SDK OpenAI &amp; Anthropic.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/sign-up">
                <ShimmerButton className="px-6 py-3 text-base font-semibold">
                  Mulai Gratis <ArrowRight className="ml-2 h-4 w-4" />
                </ShimmerButton>
              </Link>
              <Link href="/docs">
                <ShinyButton className="px-6 py-3 text-base">
                  Lihat Dokumentasi <ArrowRight className="h-4 w-4" />
                </ShinyButton>
              </Link>
            </div>
          </BlurFade>
        </div>
        <div className="relative mx-auto mt-14 max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-black/[.03] p-2 shadow-2xl dark:bg-white/[.03]">
          <BorderBeam size={260} duration={10} />
          <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#d62839]/10 via-transparent to-[#00695c]/10 p-5 text-left sm:p-8">
            <div className="mb-5 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /><span className="ml-3 text-xs text-muted-foreground">api.hookrouter.com/v1/chat/completions</span></div>
            <div className="grid gap-5 md:grid-cols-[1.1fr_.9fr] md:items-center"><pre className="overflow-auto rounded-xl bg-black/80 p-5 text-xs leading-6 text-emerald-300 shadow-inner sm:text-sm"><code>{`const response = await openai.chat.completions.create({\n  model: "assistant-fast",\n  messages: [{ role: "user", content: prompt }]\n});`}</code></pre><div className="rounded-xl border border-white/10 bg-background/70 p-5"><p className="text-xs font-medium uppercase tracking-[.2em] text-muted-foreground">Built for production</p><p className="mt-3 text-2xl font-semibold">Reliable AI, tanpa kompleksitas.</p><p className="mt-2 text-sm leading-6 text-muted-foreground">Satu endpoint untuk routing, observability, billing, dan failover.</p></div></div>
          </div>
        </div>
        <div className="relative z-10 mx-auto mt-10 max-w-5xl overflow-hidden border-y border-white/10 py-5">
          <Marquee className="[--duration:28s]" pauseOnHover={false}>
            {providers.map((provider) => (
              <div key={provider.name} className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-background/80 px-4 py-2 shadow-lg">
                <Image src={provider.logo} alt={`${provider.name} logo`} width={28} height={28} className="h-7 w-7 object-contain" />
                <span className="whitespace-nowrap text-sm font-medium text-muted-foreground">{provider.name}</span>
              </div>
            ))}
          </Marquee>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <p className="text-center text-sm font-medium uppercase tracking-[.2em] text-[#d62839]">Kenapa HookRouter?</p><h2 className="mt-3 text-center text-3xl font-semibold tracking-tight sm:text-4xl">Fondasi yang siap tumbuh bersama produkmu</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <BlurFade key={f.title} delay={i * 80}>
              <MagicCard className="h-full" gradientColor="#d62839">
                <div className="h-full p-6">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#d62839]/10 text-[#d62839]"><f.icon className="h-5 w-5" /></div>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
                </div>
              </MagicCard>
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
              <MagicCard key={m.id} gradientColor="#f5a623">
                <div className="p-4">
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
              </MagicCard>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative mx-auto max-w-4xl overflow-hidden px-4 py-16 text-center">
        <DotPattern className="opacity-35 [mask-image:radial-gradient(320px_circle_at_center,white,transparent)]" />
        <div className="relative z-10">
          <Wallet className="mx-auto mb-4 h-8 w-8 text-primary" />
          <h2 className="text-3xl font-semibold">Siap mencoba HookRouter?</h2>
          <p className="mt-2 text-muted-foreground">
            Daftar gratis, buat API key, dan mulai request dalam hitungan menit.
          </p>
          <Link href="/sign-up" className="mt-6 inline-block">
            <ShimmerButton className="px-6 py-3 text-base font-semibold">
              Daftar Sekarang <ArrowRight className="ml-2 h-4 w-4" />
            </ShimmerButton>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}