# PT. Makmur Jaya — POS Toko Kelontong

Next.js (App Router) + TypeScript + Tailwind CSS + Drizzle ORM + PostgreSQL (siap Neon). Seluruh nilai uang disimpan sebagai **integer Rupiah**.

## Menjalankan
1. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` (Neon) dan `SESSION_SECRET` (acak, ≥32 karakter; wajib di production — aplikasi gagal start bila kosong/default). `DATABASE_URL` hanya dibaca server (`process.env`) dan oleh `drizzle.config.ts`.
2. `npm install && npm run dev`
3. Saat pertama kali diakses, aplikasi membuat tabel (`CREATE TABLE IF NOT EXISTS`). Seed bergantung mode:
   - **Production** (default): hanya seed minimal — pengaturan toko, pelanggan default “Pelanggan Umum”, dan satu akun Admin dari `SEED_ADMIN_*` (password minimal 12 karakter). Tanpa data dummy.
   - **Development/demo**: seed demo lengkap (katalog & transaksi contoh). Di production data demo hanya dibuat bila `ALLOW_DEMO_SEED=1` secara eksplisit.
   Alternatif resmi: `npx drizzle-kit push` (skema di `src/db/schema.ts`, target dari `DATABASE_URL`).

Tanpa `DATABASE_URL` aplikasi memakai **mode demo** (PostgreSQL in-memory via PGlite; data hilang saat restart).

## Akun uji (seed demo development — tidak dibuat/ditampilkan di production)
| Role  | Username | Password |
|-------|----------|----------|
| Admin | admin    | admin123 |
| Kasir | kasir    | kasir123 |
| Kasir (nonaktif) | kasir2 | kasir123 |

## Struktur utama
- `src/db/` skema, DDL, seed, koneksi (`getDb()`)
- `src/server/` repo (akses data + transaksi atomik), sesi (cookie HMAC), helper API
- `src/app/api/*` API route (RBAC di server) · `src/app/(app)/*` halaman terproteksi
