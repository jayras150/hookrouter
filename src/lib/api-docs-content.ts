import {
  KeyRound,
  Rocket,
  MessageSquare,
  PanelsTopLeft,
  List,
  AlertTriangle,
  Gauge,
  BookOpen,
  type LucideIcon,
} from "lucide-react";

export interface ApiDocBlock {
  title: string;
  text?: string;
  code?: { lang: "curl" | "python" | "js"; content: string }[];
}

export interface ApiDocSection {
  id: string;
  title: string;
  icon: LucideIcon;
  description: string;
  blocks: ApiDocBlock[];
  table?: {
    title: string;
    headers: string[];
    rows: string[][];
  };
}

const API_BASE = `${process.env.NEXT_PUBLIC_APP_URL ?? "https://www.hookclip.pro"}/api/v1`;

export const apiDocs: { sections: ApiDocSection[] } = {
  sections: [
    {
      id: "quickstart",
      title: "Quickstart",
      icon: Rocket,
      description: "Langkah cepat memanggil model pertama Anda.",
      blocks: [
        {
          title: "Base URL",
          text: "Semua permintaan dikirim ke base URL berikut (gunakan environment Anda):",
          code: [
            {
              lang: "curl",
              content: `export BASE_URL="${API_BASE}"`,
            },
            {
              lang: "python",
              content: `import os\nBASE_URL = os.getenv("HOOKROUTER_BASE_URL", "${API_BASE}")`,
            },
            {
              lang: "js",
              content: `const BASE_URL = process.env.HOOKROUTER_BASE_URL ?? "${API_BASE}";`,
            },
          ],
        },
        {
          title: "Autentikasi",
          text: "Kirim API key Anda pada header Authorization:",
          code: [
            {
              lang: "curl",
              content: `curl ${"$BASE_URL"}/chat/completions \\
  -H "Authorization: Bearer sk-hr-xxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"claude-3-5-sonnet","messages":[{"role":"user","content":"Halo"}]}'`,
            },
            {
              lang: "python",
              content: `import requests\n\nresp = requests.post(\n    f"{BASE_URL}/chat/completions",\n    headers={"Authorization": "Bearer sk-hr-xxxx", "Content-Type": "application/json"},\n    json={"model": "claude-3-5-sonnet", "messages": [{"role": "user", "content": "Halo"}]},\n)\nprint(resp.json())`,
            },
            {
              lang: "js",
              content: `const resp = await fetch(\`${"${BASE_URL}"}/chat/completions\`, {\n  method: "POST",\n  headers: { Authorization: "Bearer sk-hr-xxxx", "Content-Type": "application/json" },\n  body: JSON.stringify({ model: "claude-3-5-sonnet", messages: [{ role: "user", content: "Halo" }] }),\n});\nconsole.log(await resp.json());`,
            },
          ],
        },
      ],
    },
    {
      id: "authentication",
      title: "Authentication",
      icon: KeyRound,
      description: "Cara mengautentikasi request ke gateway.",
      blocks: [
        {
          title: "Header",
          text: "Gunakan format `Bearer sk-hr-...` pada header `Authorization`. Alternatif: header `x-api-key`.",
          code: [
            { lang: "curl", content: `-H "Authorization: Bearer sk-hr-xxxxxxxxxxxx"` },
            { lang: "python", content: `headers = {"Authorization": "Bearer sk-hr-xxxxxxxxxxxx"}` },
            { lang: "js", content: `headers: { Authorization: "Bearer sk-hr-xxxxxxxxxxxx" }` },
          ],
        },
        {
          title: "IP Whitelist",
          text: "Jika API key Anda memiliki whitelist IP, pastikan request datang dari IP terdaftar. Request dari IP lain ditolak (401).",
        },
      ],
    },
    {
      id: "chat",
      title: "Chat Completions",
      icon: MessageSquare,
      description: "Endpoint OpenAI-compatible POST /v1/chat/completions",
      blocks: [
        {
          title: "Request",
          text: "Body standar OpenAI Chat Completions. Dukung streaming (`stream: true`) dan non-stream.",
          code: [
            {
              lang: "curl",
              content: `curl ${"$BASE_URL"}/chat/completions \\\n  -H "Authorization: Bearer sk-hr-xxx" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "model": "gpt-4o-mini",\n    "messages": [{"role": "user", "content": "Tulis ringkasan singkat" }],\n    "max_tokens": 512,\n    "stream": false\n  }'`,
            },
            {
              lang: "python",
                          content: `import requests\n\nresp = requests.post(\n    f"{BASE_URL}/chat/completions",\n    headers={"Authorization": "Bearer sk-hr-xxx"},\n    json={"model": "gpt-4o-mini", "messages": [{"role": "user", "content": "Hi"}], "max_tokens": 512},\n    stream=True,\n)\nfor line in resp.iter_lines():\n    if line and line.startswith(b"data: "):\n        print(line.decode())`,
            },
            {
              lang: "js",
              content: `const resp = await fetch(\`${"${BASE_URL}"}/chat/completions\`, {\n  method: "POST",\n  headers: { Authorization: "Bearer sk-hr-xxx", "Content-Type": "application/json" },\n  body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: "Hi" }], stream: true }),\n});\nconst reader = resp.body.getReader();\n// iterasi SSE chunks...`,
            },
          ],
        },
        {
          title: "Response (non-stream)",
          text: "Response dalam format OpenAI standar: `choices[].message.content`, `usage.prompt_tokens`, `usage.completion_tokens`.",
        },
      ],
    },
    {
      id: "messages",
      title: "Messages (Anthropic)",
      icon: PanelsTopLeft,
      description: "Endpoint Anthropic-compatible POST /v1/messages",
      blocks: [
        {
          title: "Request",
          text: "Kirim body format Anthropic Messages (`model`, `messages`, `max_tokens`). Gateway menerjemahkan ke upstream secara otomatis.",
          code: [
            {
              lang: "curl",
              content: `curl ${"$BASE_URL"}/messages \\\n  -H "Authorization: Bearer sk-hr-xxx" \\\n  -H "anthropic-version: 2023-06-01" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "model": "claude-3-5-sonnet",\n    "max_tokens": 512,\n    "messages": [{"role": "user", "content": "Halo"}]\n  }'`,
            },
            {
              lang: "python",
              content: `import requests\n\nresp = requests.post(\n    f"{BASE_URL}/messages",\n    headers={"Authorization": "Bearer sk-hr-xxx", "anthropic-version": "2023-06-01"},\n    json={"model": "claude-3-5-sonnet", "max_tokens": 512, "messages": [{"role": "user", "content": "Halo"}]},\n)\nprint(resp.json())`,
            },
            {
              lang: "js",
              content: `const resp = await fetch(\`${"${BASE_URL}"}/messages\`, {\n  method: "POST",\n  headers: { Authorization: "Bearer sk-hr-xxx", "anthropic-version": "2023-06-01" },\n  body: JSON.stringify({ model: "claude-3-5-sonnet", max_tokens: 512, messages: [{ role: "user", content: "Halo" }] }),\n});\nconsole.log(await resp.json());`,
            },
          ],
        },
      ],
    },
    {
      id: "models",
      title: "Models",
      icon: List,
      description: "Daftar model yang tersedia",
      blocks: [
        {
          title: "GET /v1/models",
          text: "Mengembalikan daftar model publik (alias masking) yang aktif.",
          code: [
            { lang: "curl", content: `curl ${"$BASE_URL"}/models -H "Authorization: Bearer sk-hr-xxx"` },
            { lang: "python", content: `import requests\nprint(requests.get(f"{BASE_URL}/models", headers={"Authorization": "Bearer sk-hr-xxx"}).json())` },
            { lang: "js", content: `const r = await fetch(\`${"${BASE_URL}"}/models\`, { headers: { Authorization: "Bearer sk-hr-xxx" } });\nconsole.log(await r.json());` },
          ],
        },
      ],
    },
    {
      id: "errors",
      title: "Error Codes",
      icon: AlertTriangle,
      description: "Kode error standar gateway.",
      blocks: [],
      table: {
        title: "Error Codes",
        headers: ["Code", "HTTP", "Deskripsi"],
        rows: [
          ["INVALID_API_KEY", "401", "API key salah, revoked, atau IP tidak diizinkan"],
          ["INSUFFICIENT_BALANCE", "402", "Saldo tidak mencukupi untuk request"],
          ["KEY_BUDGET_EXCEEDED", "403", "Batas budget API key tercapai"],
          ["MODEL_NOT_FOUND", "404", "Model tidak ditemukan / nonaktif"],
          ["RATE_LIMIT_EXCEEDED", "429", "Rate limit (RPM/TPM) terlampaui"],
          ["UPSTREAM_ERROR", "5xx", "Error dari upstream provider"],
          ["NO_HEALTHY_PROXY", "503", "Tidak ada proxy sehat (fail-closed)"],
          ["NO_UPSTREAM_KEY", "503", "Tidak ada upstream key aktif"],
        ],
      },
    },
    {
      id: "rate-limits",
      title: "Rate Limits",
      icon: Gauge,
      description: "Batasan kecepatan per model dan per API key.",
      blocks: [
        {
          title: "Model RPM/TPM",
          text: "Setiap model alias memiliki RPM (requests per minute) dan TPM (tokens per minute). Saat terlampaui, gateway membalas 429 dengan header `Retry-After`.",
        },
        {
          title: "Budget per Key",
          text: "API key dapat dibatasi budget IDR. Saat budget habis, request ditolak dengan 403 KEY_BUDGET_EXCEEDED.",
        },
      ],
    },
    {
      id: "playground",
      title: "Playground",
      icon: BookOpen,
      description: "Uji model tanpa menulis kode.",
      blocks: [
        {
          title: "Coba langsung",
          text: "Buka menu Playground untuk mencoba model, atur temperature & max tokens, dan lihat perkiraan biaya per respons.",
        },
      ],
    },
  ],
};
