# HookRouter — AI Gateway (SaaS)

Platform SaaS AI API Gateway: akses model AI melalui satu API key
dengan **mandatory outbound proxy pool** (fail-closed), key pool multi-API key
dengan failover, billing pay-as-you-go (IDR), serta Admin & Client Dashboard.

## Fitur Utama

- **Gateway multi-format**: `POST /v1/chat/completions`, `POST /v1/messages`
  (Anthropic), `GET /v1/models`, `POST /v1/embeddings`, mendukung SSE streaming.
- **Katalog model**: model dikelola melalui konfigurasi terpusat dengan guard privasi.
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
- PostgreSQL 14+ melalui **Aiven atau Supabase** (Docker opsional)
- Akun [Clerk](https://clerk.com) (publishable + secret key)
- Akun Xendit untuk top-up sungguhan

## Setup Development dengan Aiven atau Supabase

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

# 3. Isi DATABASE_URL PostgreSQL managed
# Aiven:
# DATABASE_URL="postgresql://avnadmin:PASSWORD@HOST:PORT/defaultdb?sslmode=require&schema=public"
# Supabase (direct connection):
# DATABASE_URL="postgresql://postgres:PASSWORD@db.PROJECT.supabase.co:5432/postgres?sslmode=require&schema=public"
# Supabase (pooler bila direct tidak tersedia):
# DATABASE_URL="postgresql://postgres.PROJECT:PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true&schema=public"
# Jangan commit .env dan jangan menaruh password di README.

# 4. Validasi koneksi dan migrasi ke database managed
npx prisma validate
npm run db:deploy
npm run db:seed

# 5. Jalankan dev
npm run dev
# buka http://localhost:3000
```

### Migrasi database baru

Untuk database Aiven/Supabase yang kosong:

```bash
npm run db:deploy
npm run db:seed
```

Seed hanya membuat data demo dasar. Request Logs sebaiknya berasal dari traffic
gateway nyata; jangan menganggap data seed sebagai penggunaan user produksi.

`db:deploy` menjalankan migration yang sudah ada tanpa menghapus data. Jangan
menjalankan `prisma migrate reset` pada database produksi/managed karena akan
menghapus seluruh schema. Jika database sudah berisi aplikasi lain, gunakan
schema terpisah, misalnya `&schema=hookrouter`, lalu buat schema tersebut dulu
dengan akses SQL admin.

### Alternatif Docker lokal

Docker tetap tersedia untuk development offline:

```bash
docker compose up -d postgres
npm run db:migrate
npm run db:seed
```

> **Catatan seed**: upstream key & proxy yang di-seed adalah *dummy* (format
> valid, tidak sungguhan). Ganti dengan key & proxy asli via **Admin UI**.
> Tanpa proxy sehat, gateway menjawab `503 NO_HEALTHY_PROXY` (fail-closed).

## Menjadikan User sebagai Admin

Akses admin ditentukan oleh kolom `role` pada tabel `User`, bukan hanya oleh
email atau metadata Clerk. User harus sudah pernah login agar record-nya
tersinkron ke database.

Pastikan `DATABASE_URL` mengarah ke database yang benar, lalu jalankan query
berikut di PowerShell. Ganti email sesuai user yang ingin diberi akses admin:

```powershell
$sql = 'UPDATE "User" SET role = ''ADMIN'' WHERE lower(email) = lower(''user@example.com'');'
$sql | npx prisma db execute --stdin --schema prisma/schema.prisma
```

Verifikasi role user:

```powershell
npx tsx -e 'import "dotenv/config"; import { PrismaClient } from "./src/generated/prisma/client"; const p=new PrismaClient(); p.user.findUnique({where:{email:"user@example.com"},select:{email:true,role:true,status:true}}).then(console.log).finally(()=>p["$disconnect"]());'
```

Setelah role berubah menjadi `ADMIN`:

1. Logout dari Clerk.
2. Login kembali agar session diperbarui.
3. Buka `http://localhost:3000/admin`.

Jangan menjalankan `prisma migrate reset` untuk mengubah role karena perintah
tersebut menghapus seluruh data database. Jangan menaruh password database di
README atau commit file `.env`.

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
- **Xendit**: endpoint `POST /api/v1/webhooks/xendit` — verifikasi `XENDIT_CALLBACK_TOKEN`,
  idempotency via `WebhookEvent` ledger, validasi nominal, auto-kredit saldo & invoice
  PDF. Atur URL callback HTTPS publik ini di dashboard Xendit.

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
    xendit.ts         # Invoice + callback token verification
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