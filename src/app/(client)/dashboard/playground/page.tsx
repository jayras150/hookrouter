"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Send, Loader2 } from "lucide-react";
import { formatIDR } from "@/lib/utils";
import { useAsyncData } from "@/hooks/use-async-data";
import { toast } from "sonner";

interface CatalogModel {
  id: string;
  slug: string;
  name: string;
  priceInput: number;
  priceOutput: number;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function PlaygroundPage() {
  const [models, setModels] = useState<CatalogModel[]>([]);
  const [model, setModel] = useState("");
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastUsage, setLastUsage] = useState<{
    promptTokens: number;
    completionTokens: number;
    costIdr: number;
  } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { loading: modelsLoading, error: modelsError } = useAsyncData(async () => {
    const res = await fetch("/api/v1/models_catalog");
    const data = (await res.json()) as { models: CatalogModel[] };
    setModels(data.models.filter((m) => m.id !== "__embedding__"));
    if (!model && data.models.length > 0) setModel(data.models[0].slug);
    return data;
  }, []);

  function estimateCost(prompt: number, completion: number) {
    const m = models.find((x) => x.slug === model);
    if (!m) return 0;
    return Math.ceil(
      ((prompt / 1e6) * m.priceInput + (completion / 1e6) * m.priceOutput) * 100
    ) / 100;
  }

  async function send() {
    if (!input.trim() || busy || !model) return;
    setBusy(true);
    const userMsg: ChatMessage = { role: "user", content: input };
    const history: ChatMessage[] = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setLastUsage(null);

    try {
      const res = await fetch("/api/v1/playground", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            ...(systemPrompt
              ? [{ role: "system", content: systemPrompt }]
              : []),
            ...history.map((m) => ({ role: m.role, content: m.content })),
          ],
          temperature,
          maxTokens,
          stream: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "Gagal memanggil model.");
        return;
      }
      const reply = data.choices?.[0]?.message?.content ?? "";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      setLastUsage({
        promptTokens: data.usage?.prompt_tokens ?? 0,
        completionTokens: data.usage?.completion_tokens ?? 0,
        costIdr: estimateCost(
          data.usage?.prompt_tokens ?? 0,
          data.usage?.completion_tokens ?? 0
        ),
      });
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Playground</h1>
        <p className="text-muted-foreground">
          Uji model langsung dari browser tanpa menulis kode.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Konfigurasi</CardTitle>
            <CardDescription>Parameter request</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Model</Label>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger>
                  <SelectValue placeholder={modelsLoading ? "Memuat…" : "Pilih model"} />
                </SelectTrigger>
                <SelectContent>
                  {models.map((m) => (
                    <SelectItem key={m.slug} value={m.slug}>
                      {m.slug}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {modelsError ? (
                <p className="text-xs text-destructive">{modelsError}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Temperature: {temperature.toFixed(1)}</Label>
              </div>
              <Slider
                min={0}
                max={2}
                step={0.1}
                value={[temperature]}
                onValueChange={(v) => setTemperature(v[0])}
              />
            </div>

            <div className="space-y-2">
              <Label>Max Tokens: {maxTokens}</Label>
              <Slider
                min={16}
                max={8192}
                step={16}
                value={[maxTokens]}
                onValueChange={(v) => setMaxTokens(v[0])}
              />
            </div>

            <div className="space-y-1">
              <Label>System Prompt (opsional)</Label>
              <Textarea
                rows={3}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Kamu adalah asisten yang ramah…"
              />
            </div>

            {lastUsage ? (
              <div className="rounded-md border p-3 text-sm">
                <p className="text-xs text-muted-foreground">Usage respons terakhir</p>
                <p className="tabular-nums">
                  {lastUsage.promptTokens} in / {lastUsage.completionTokens} out
                </p>
                <Badge variant="secondary" className="mt-1">
                  ± {formatIDR(lastUsage.costIdr)}
                </Badge>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardContent className="flex flex-1 flex-col pt-6">
            <div className="flex-1 space-y-3 overflow-y-auto rounded-lg bg-muted/40 p-4 min-h-[320px]">
              {messages.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground">
                  Mulai percakapan… Pesan akan tampil di sini.
                </p>
              ) : (
                messages.map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                      m.role === "user"
                        ? "ml-auto bg-primary text-primary-foreground"
                        : "bg-card"
                    }`}
                  >
                    <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
                  </div>
                ))
              )}
              {busy ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Menunggu respons…
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>

            <div className="mt-4 flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Ketik pesan… (Enter untuk kirim)"
                disabled={busy}
              />
              <Button onClick={send} disabled={busy || !input.trim()}>
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}