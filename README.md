# HookRouter — AI Proxy & Model Masking Gateway (SaaS)

Platform SaaS AI API Gateway: akses model AI (masking) melalui satu API key
dengan **mandatory outbound proxy pool** (fail-closed), key pool multi-API key
dengan failover, billing pay-as-you-go (IDR), serta Admin & Client Dashboard.

## Fitur Utama

- **Gateway multi-format**: `POST /v1/chat/completions`, `POST /v1/messages`
  (Anthropic), `GET /v1/models`, `POST /v1/embeddings`, mendukung SSE streaming.
- **Model masking**: mapping model publik → upstream `solar-mini-4` / `solar-pro-4`,
  dengan identity guard anti-bocor (template jawaban seragam).
- **Proxy pool wajib (fail-closed)**: tiap outbound lewat proxy `http(s)`/`socks5(h)`
  via `undici` / `socks-proxy-agent`; tanpa proxy sehat → 503 `NO_HEALTHY_PROXY`.
  Health check otomatis di service worker terpisah.
- **Multi API key upstream**: round-robin + failover otomatis saat 429/5xx.
- **Billing anti-overdraft**: hold saldo + reconcile/refund atomik; key budget,
  RPM/TPM rate-limit; RequestLog dicatat termasuk 402/429/503.
- **Admin dashboard**: CRUD user/model/upstream key/proxy, analytics, logs.
- **Client dashboard (multi-tenant)**: API keys, katalog model, usage + export CSV,
  billing (top-up Midtrans Snap + invoice PDF), docs, playground, settings.
- **Clerk auth** (Email/Password, Google, GitHub), dark/light mode, responsive.

## Tech Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui + Magic UI ·
Prisma (PostgreSQL) · Clerk · Midtrans · undici · socks-proxy-agent · pdf-lib

## Persyaratan

- Node.js 20+ (dipakai 22)
- Docker Desktop (untuk PostgreSQL dev)
- Akun [Clerk](https://clerk.com) (publishable + secret key)
- (Opsional) Akun Midtrans untuk top-up sungguhan

## Setup Development

```bash
# 1. Install dependencies
npm install

# 2. Konfigurasi environment
cp .env.example .env
# isi: DATABASE_URL, UPSTREAM_SOLAR_BASE_URL, UPSTREAM_ENCRYPTION_KEY (32 byte hex),
#      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, CLERK_WEBHOOK_SECRET,
#      MIDTRANS_SERVER_KEY, MIDTRANS_CLIENT_KEY

# Generate kunci enkripsi (64 hex karakter):
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 3. Jalankan PostgreSQL (Docker)
docker compose up -d postgres

# 4. Migrasi + seed (model contoh, user demo, upstream key dummy, proxy contoh)
npm run db:migrate
npm run db:seed

# 5. Jalankan dev
npm run dev
# buka http://localhost:3000
```

> **Catatan seed**: upstream key & proxy yang di-seed adalah *dummy* (format
> valid, tidak sungguhan). Ganti dengan key & proxy asli via **Admin UI**.
> Tanpa proxy sehat, gateway menjawab `503 NO_HEALTHY_PROXY` (fail-closed).

## Scripts

| Command | Deskripsi |
| --- | --- |
| `npm run dev` | Dev server (Next.js) |
| `npm run build` | Production build (standalone) |
| `npm start` | Jalankan hasil build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Prisma migrate dev |
| `npm run db:deploy` | Prisma migrate deploy (prod) |
| `npm run db:seed` | Seed data |
| `npm run db:studio` | Prisma Studio |
| `npm run worker` | Service worker (health check proxy + notifikasi) |

## Deploy Docker / VPS

```bash
# 1. Siapkan .env produksi (lihat .env.example)
# 2. Jalankan stack (postgres + web + worker)
docker compose -f docker-compose.prod.yml up -d --build

# 3. Migrasi database (sekali)
docker compose -f docker-compose.prod.yml exec web npx prisma migrate deploy

# 4. Seed (opsional)
docker compose -f docker-compose.prod.yml exec web npx prisma db seed
```

Arsitektur: service `web` (Next.js standalone) + `worker` (health check &
notifikasi, image sama, command berbeda) + `postgres`.

## Webhook Setup

- **Clerk**: endpoint `POST /api/webhooks/clerk` — sinkronisasi user (Svix verify,
  idempotent). Set `CLERK_WEBHOOK_SECRET`.
- **Midtrans**: endpoint `POST /api/v1/webhooks/midtrans` — verifikasi signature
  HMAC SHA-512, idempotency via `WebhookEvent` ledger, auto-kredit saldo & invoice
  PDF. Atur di dashboard Midtrans: HTTPS URL publik Anda.

## Struktur Folder (ringkas)

```
src/
  app/
    (public)/         # landing, pricing, docs publik, sign-in/up
    (client)/         # client dashboard (multi-tenant)
    (admin)/          # admin dashboard
    api/v1/*          # gateway + API client + webhooks
  components/
    ui/               # shadcn/ui
    magicui/          # Magic UI (border-beam, marquee, blur-fade, count-up…)
    layout/           # AppShell (sidebar + topbar), theme toggle
    admin/            # tabel CRUD admin
    client/           # tabel API keys client
  lib/
    gateway/          # engine: registry, key pool, proxy pool, health,
                      # identity guard, billing, adapters, transports (http/socks)
    crypto.ts         # AES-256-GCM + SHA-256
    midtrans.ts       # Snap + verify signature
    invoice.ts        # PDF via pdf-lib
scripts/
  worker.ts           # service worker (cron health check + alert)
```

## Environment (`.env.example`)

Semua variabel didokumentasikan di [.env.example](./.env.example). Wajib:
`DATABASE_URL` · `UPSTREAM_ENCRYPTION_KEY` · `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` ·
`CLERK_SECRET_KEY`.

## Catatan Arsitektur

- **Fail-closed**: tidak ada jalur outbound tanpa proxy (selalu
  `NO_HEALTHY_PROXY` bila pool kosong/buruk).
- **Isolasi data**: semua query client difilter `userId` (Clerk session).
- **Billing**: hold → upstream → reconcile; saldo tidak pernah minus.
- **Keamanan**: upstream key & kredensial proxy dienkripsi AES-256-GCM;
  client API key disimpan SHA-256 (plain hanya tampil sekali saat dibuat).
- **Threshold alert** (saldo rendah, usage %) diproses oleh service worker
  terpisah agar aman saat multi-replica.

## Lisensi

Properti pribadi — untuk keperluan proyek ini.