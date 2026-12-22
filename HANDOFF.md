# HANDOFF — Paket Kerja LADESA untuk Repo `desa-administrative`

Folder `handoff/` (di `LombaWEB2/`) adalah paket yang disalin ke root repo baru `https://github.com/mtaqinnaufal/desa-administrative` agar dua developer + dua agent bisa bekerja paralel tanpa saling menimpa dan hemat token.

## Isi paket

| Path setelah disalin ke repo | Fungsi |
| --- | --- |
| `AGENTS.md` | Aturan wajib semua agent: urutan baca, kepemilikan file, aturan token, Git/PR, DoD, format status |
| `docs/CONTRACT.md` | Kontrak beku: env, akun demo, rute, tipe domain, akses data/Storage, semua RPC + bentuk JSON + kode error, export shared UI/lib/guards, dependency & script |
| `docs/plans/2026-12-22-ladesa-prd.md` | PRD lengkap (sumber perilaku produk; JANGAN dibaca penuh oleh agent — hanya bagian yang ditunjuk prompt) |
| `docs/plans/dev-split.md` | Pembagian task Track A/B, gate harian, alur branch/PR, integrasi, cut list, deliverable non-kode |
| `docs/PANDUAN-DEVELOPMENT.md` | **Panduan langkah demi langkah untuk kedua developer** (install tools, setup Supabase/Vercel, eksekusi tiap task, uji manual, QA, PDF/video, submit) |
| `prompts/track-a.md` | Prompt siap copy untuk A1–A6 + prompt re-anchor & fix |
| `prompts/track-b.md` | Prompt siap copy untuk B1–B7 + prompt re-anchor & fix |
| `docs/status/track-a.md`, `track-b.md` | Status hidup tiap track (≤12 baris); diupdate agent tiap task |
| `README.md`, `docs/CHECKLIST-PENGUMPULAN.md`, `docs/PANDUAN-PENGGUNAAN.md` | BERASAL DARI `axis-competition/submission-template` (jangan tertimpa) |

> Catatan: file ini sengaja bernama `HANDOFF.md` (bukan `README.md`) agar tidak menimpa `README.md` template AXIS saat disalin.

## Bootstrap sekali saja (Gate 0)

### 1. Isi repo kosong dengan template AXIS + PRD + paket ini
Jalankan di PowerShell (sesuaikan path sumber bila perlu):

```powershell
cd D:\ProjectWorkspace
git clone https://github.com/mtaqinnaufal/desa-administrative.git
cd desa-administrative

# Template resmi AXIS
git clone --depth 1 https://github.com/axis-competition/submission-template.git _template
Copy-Item _template\README.md .\README.md -Force
New-Item -ItemType Directory -Force .\docs | Out-Null
Copy-Item _template\docs\* .\docs\ -Recurse -Force
Remove-Item _template -Recurse -Force

# Paket kerja (PRD, kontrak, split, prompt, status)
Copy-Item D:\ProjectWorkspace\laprakBASDAT\LombaWEB2\handoff\* . -Recurse -Force

git add .
git commit -m "chore: inisialisasi repo LADESA (template AXIS, PRD, kontrak kerja)"
git push origin main
```

Jika `git clone` mengeluh repo kosong, itu normal. Setelah push, repo berisi `README.md` template, `docs/CONTRACT.md`, `docs/plans/*`, `docs/status/*`, `prompts/*`, `AGENTS.md`, `HANDOFF.md`.

### 2. Undang kedua developer
GitHub repo → Settings → Collaborators → undang teman. Berdua `git clone` repo lalu buka di folder kerja masing-masing.

### 3. Siapkan layanan (sebelum/paralel dengan B1)
- **Supabase**: buat 1 proyek (region terdekat, mis. Singapore). Catat Project URL, anon/publishable key, service_role key, dan database password. (Opsional bila mampu: proyek terpisah untuk produksi/demo.)
- **Vercel**: import repo GitHub `desa-administrative`; framework Vite; build `npm run build`; output `dist`. Isi Environment Variables produksi & preview: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_DEMO_PASSWORD`, `VITE_PUBLIC_BASE_URL` (domain produksi final, tanpa slash akhir).
- **`.env.local`** (tidak di-commit): setelah B1 merge, salin `.env.example` → `.env.local` dan isi semua variabel (bagian 2 `docs/CONTRACT.md`). Bagikan nilainya hanya lewat chat privat/Password manager. `DEMO_PASSWORD` = `VITE_DEMO_PASSWORD` (buat kata sandi demo yang kuat, bukan kata sandi akun pribadi).
- **Supabase CLI + migrasi** (setelah B1 merge): `npx supabase login`, `npx supabase link --project-ref <project-ref>`, lalu `npm run db:push`. Bila CLI bermasalah, tempel file di `supabase/migrations/` berurutan di Supabase SQL Editor.

### 4. Mulai bekerja (sesi agent pertama, paralel)
- **Developer Track A**: buka sesi agent baru di root repo → copy blok **Prompt A1** dari `prompts/track-a.md`.
- **Developer Track B**: buka sesi agent baru di root repo → copy blok **Prompt B1** dari `prompts/track-b.md`. **Prioritaskan B1** dan merge secepatnya; Track A butuh `package.json`, dependency, dan `.env.example` untuk menjalankan seed.

## Alur harian singkat

1. Pagi: `git checkout main && git pull`; baca `docs/status/track-a.md` & `track-b.md`; lihat gate di `docs/plans/dev-split.md` §3.
2. Buat branch sesuai task (`a/01-fondasi-db`, `b/01-scaffold`, dst.).
3. Sesi agent **baru** → copy satu prompt task → biarkan agent membaca `AGENTS.md`/`CONTRACT.md`/PRD bagiannya.
4. Review diff singkat (`git diff --stat main...HEAD`), cek CI + hasil test, minta perbaikan lewat prompt re-anchor bila perlu.
5. Squash & merge PR; kabari track lain bila membuka dependency; update status (agent sudah melakukannya).
6. Sore/malam: seed ulang (`npm run seed`) bila perlu, smoke test preview Vercel, cek gate.

## Urutan task (ringkas)

| Waktu | Track A | Track B |
| --- | --- | --- |
| Hari 0 (22 Des) | A1 fondasi DB → A2 RPC + test:rls | **B1 scaffold (cepat!)** → B2 UI/workflow/lib → B3 auth+router+shell+login |
| Hari 1 (23 Des) | A3 Surat + verifikasi publik | B4 Pengaduan + dasbor Warga |
| Hari 2 (24 Des) | A4 Bansos → A5 Dasbor Pusat | B5 Aset → B6 Portal publik + antrean admin |
| Hari 3 (25 Des) | A6 QA backend/RLS + bukti | B7 QA frontend/a11y/README/rilis |

Detail lengkap, gate, integrasi, dan cut list: `docs/plans/dev-split.md`.

## Yang tidak boleh dilakukan
- Push langsung ke `main` atau mengedit file milik track lain.
- Menempel PRD penuh / kredensial ke prompt, PR, README, atau commit.
- Menaruh `SUPABASE_SERVICE_ROLE_KEY` di env `VITE_*` atau kode frontend.
- Menulis kata sandi akun demo di README publik/PDF (kirim via kanal resmi panitia).
- Menambah fitur di luar PRD §2.1–2.14 sebelum deadline (lihat non-goals & cut list).
