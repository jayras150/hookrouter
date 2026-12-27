"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, Check } from "lucide-react";
import { apiDocs } from "@/lib/api-docs-content";

export default function DocsPage() {
  const [active, setActive] = useState("quickstart");
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(text: string, id: string) {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  const section = apiDocs.sections.find((s) => s.id === active) ?? apiDocs.sections[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">API Documentation</h1>
        <p className="text-muted-foreground">
          Mulai integrasi dengan base URL &amp; API key Anda.
        </p>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[220px_1fr]">
        <ScrollArea className="h-fit rounded-lg border p-2 lg:sticky lg:top-20">
          {apiDocs.sections.map((s) => (
            <button
              key={s.id}
              className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                active === s.id
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              }`}
              onClick={() => setActive(s.id)}
            >
              <s.icon className="h-4 w-4" />
              {s.title}
            </button>
          ))}
        </ScrollArea>

        <div className="min-w-0 space-y-6">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader>
              <CardTitle>{section.title}</CardTitle>
              <CardDescription>{section.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {section.blocks.map((block, i) => (
                <div key={i} className="min-w-0 space-y-2">
                  <h3 className="text-sm font-semibold">{block.title}</h3>
                  {block.text ? (
                    <p className="text-sm text-muted-foreground">{block.text}</p>
                  ) : null}
                  {block.code ? (
                    <Tabs defaultValue={block.code[0]?.lang ?? "curl"}>
                      <TabsList>
                        {block.code.map((c) => (
                          <TabsTrigger key={c.lang} value={c.lang}>
                            {c.lang === "curl" ? "cURL" : c.lang === "python" ? "Python" : "JavaScript"}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                      {block.code.map((c) => (
                        <TabsContent key={c.lang} value={c.lang}>
                          <div className="relative">
                            <pre className="overflow-x-auto rounded-md bg-muted p-4 pr-12 text-xs leading-relaxed">
                              <code>{c.content}</code>
                            </pre>
                            <Button
                              plain
                              variant="ghost"
                              size="icon"
                              className="absolute right-2 top-2 h-8 w-8 rounded-md bg-background/70 text-muted-foreground hover:bg-background hover:text-foreground"
                              aria-label="Salin kode"
                              onClick={() => copy(c.content, `${block.title}-${c.lang}`)}
                            >
                              {copied === `${block.title}-${c.lang}` ? (
                                <Check className="h-4 w-4 text-emerald-500" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </TabsContent>
                      ))}
                    </Tabs>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>

          {section.table ? (
            <Card>
              <CardHeader>
                <CardTitle>{section.table.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      {section.table.headers.map((h) => (
                        <TableHead key={h}>{h}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {section.table.rows.map((r, idx) => (
                      <TableRow key={idx}>
                        {r.map((cell, j) => (
                          <TableCell key={j} className={j === 0 ? "font-mono text-xs" : "text-xs"}>
                            {cell}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}