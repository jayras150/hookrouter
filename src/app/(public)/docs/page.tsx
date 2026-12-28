"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowRight } from "lucide-react";

const API_BASE = `${process.env.NEXT_PUBLIC_APP_URL ?? "https://www.hookclip.pro"}/api/v1`;

const CODE_SAMPLES: Record<
  string,
  { lang: string; label: string; content: string }[]
> = {
  quickstart: [
    {
      lang: "curl",
      label: "cURL",
      content: `curl ${API_BASE}/chat/completions \\
  -H "Authorization: Bearer sk-hr-xxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"claude-3-5-sonnet","messages":[{"role":"user","content":"Halo"}]}'`,
    },
    {
      lang: "python",
      label: "Python",
      content: `import requests\n\nresp = requests.post(\n    "${API_BASE}/chat/completions",\n    headers={"Authorization": "Bearer sk-hr-xxxxxxxx"},\n    json={"model": "claude-3-5-sonnet", "messages": [{"role": "user", "content": "Halo"}]},\n)\nprint(resp.json())`,
    },
    {
      lang: "js",
      label: "JavaScript",
      content: `const resp = await fetch("${API_BASE}/chat/completions", {\n  method: "POST",\n  headers: { Authorization: "Bearer sk-hr-xxxxxxxx" },\n  body: JSON.stringify({ model: "claude-3-5-sonnet", messages: [{ role: "user", content: "Halo" }] }),\n});\nconsole.log(await resp.json());`,
    },
  ],
};

export default function PublicDocsPage() {
  return (
    <main className="min-h-screen">
      <nav className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <Link href="/" className="font-semibold">
            HookRouter Docs
          </Link>
          <div className="flex gap-2">
            <Link href="/pricing">
              <Button variant="ghost">Pricing</Button>
            </Link>
            <Link href="/sign-in">
              <Button>Masuk</Button>
            </Link>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-semibold">Dokumentasi API Publik</h1>
        <p className="mt-2 text-muted-foreground">
          Mulai integrasi dengan HookRouter. Format endpoint OpenAI-compatible
          &amp; Anthropic-compatible.
        </p>

        <div className="mt-8 space-y-6">
          <Card>
            <CardContent className="pt-6">
              <h2 className="text-xl font-semibold">Quickstart</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Buat API key di dashboard, lalu salin contoh berikut:
              </p>
              <div className="mt-4">
                <Tabs defaultValue="curl">
                  <TabsList>
                    {CODE_SAMPLES.quickstart.map((s) => (
                      <TabsTrigger key={s.lang} value={s.lang}>
                        {s.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {CODE_SAMPLES.quickstart.map((s) => (
                    <TabsContent key={s.lang} value={s.lang}>
                      <pre className="overflow-x-auto rounded-md bg-muted p-4 text-xs leading-relaxed">
                        <code>{s.content}</code>
                      </pre>
                    </TabsContent>
                  ))}
                </Tabs>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h2 className="text-xl font-semibold">Endpoint</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <code className="rounded bg-muted px-2 py-1 font-mono text-xs">
                    POST /v1/chat/completions
                  </code>{" "}
                  — Chat OpenAI-compatible (dukung streaming)
                </li>
                <li>
                  <code className="rounded bg-muted px-2 py-1 font-mono text-xs">
                    POST /v1/messages
                  </code>{" "}
                  — Anthropic Messages (dukung streaming)
                </li>
                <li>
                  <code className="rounded bg-muted px-2 py-1 font-mono text-xs">
                    GET /v1/models
                  </code>{" "}
                  — Daftar model aktif
                </li>
                <li>
                  <code className="rounded bg-muted px-2 py-1 font-mono text-xs">
                    GET /v1/health
                  </code>{" "}
                  — Status gateway
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h2 className="text-xl font-semibold">Autentikasi</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Gunakan header <code className="font-mono text-xs">Authorization: Bearer sk-hr-...</code>.
                API key Anda dibuat &amp; dikelola di dashboard. Jangan pernah
                membagikan key (sekali tampil saat dibuat).
              </p>
            </CardContent>
          </Card>

          <div className="flex justify-center pt-4">
            <Link href="/sign-up">
              <Button size="lg">
                Daftar &amp; dapatkan API key <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
