# PANDUAN DEVELOPMENT LADESA — Langkah demi Langkah untuk 2 Orang + 2 Agent

Panduan ini menjelaskan **apa yang harus Anda dan teman Anda lakukan dari nol sampai web siap dikumpulkan** ke lomba AXIS 2026 (Kategori B). Semua perintah ditulis untuk Windows + PowerShell (jika memakai Git Bash/Linux/macOS, sesuaikan sintaks salin file). Bacalah sekali dari awal ke akhir sebelum mulai, lalu ikuti per hari.

> **Prinsip utama:** agent boleh menulis kode, tetapi **manusia yang memutuskan, menjalankan perintah penting, mengecek hasil, dan melakukan merge**. Jangan biarkan agent push langsung ke `main`.

---

## 0. Gambaran besar & pembagian peran

Anda berdua (sebut saja **Orang 1** dan **Orang 2**) bekerja di satu repo GitHub: `https://github.com/mtaqinnaufal/desa-administrative`.

| Peran | Pemilik | Tugas utama |
| --- | --- | --- |
| **Track A** | Orang 1 (disarankan yang lebih nyaman dengan database/SQL) | Semua backend: tabel, RLS, RPC, seed, uji RLS; modul **Surat**, **Bansos**, **Verifikasi publik**, **Dasbor Admin Pusat** |
| **Track B** | Orang 2 | Fondasi frontend: scaffold, dependency, komponen UI & workflow, auth, router, login; modul **Pengaduan**, **Aset**, **Portal publik + lacak**, **Antrean/dasbor admin RT–RW & Pusat** |
| **Bersama** | keduanya | Review PR, uji aplikasi di browser, isi README, buat PDF ringkasan & video, kirim ke panitia |

**Aturan kepemilikan file:** setiap orang hanya mengedit folder miliknya (daftar lengkap di `AGENTS.md` §3). Dengan begitu dua agent tidak saling menimpa. Detail teknis (nama rute, RPC, tipe, komponen shared) sudah dibekukan di `docs/CONTRACT.md` — **jangan diubah sepihak**.

**Urutan besar:**

| Waktu | Track A (Orang 1) | Track B (Orang 2) |
| --- | --- | --- |
| Persiapan | Install tools, buat akun, isi repo | sama |
| **Hari 0 (22 Des)** | A1 fondasi DB → A2 semua RPC + uji RLS | **B1 scaffold (merge cepat!)** → B2 UI/workflow/lib → B3 auth+router+login |
| **Hari 1 (23 Des)** | A3 Surat + verifikasi publik | B4 Pengaduan + dasbor Warga |
| **Hari 2 (24 Des)** | A4 Bansos → A5 Dasbor Pusat | B5 Aset → B6 Portal publik + antrean admin |
| **Hari 3 (25 Des)** | A6 QA backend/RLS + bukti uji | B7 QA frontend/a11y + README + rilis |
| **Deadline** | **25 Desember 2026, 23.59 WIB** (target internal: selesai & terkirim sebelum 20.00 WIB) | |

---

## 1. Persiapan (lakukan berdua, ±30–45 menit)

### 1.1 Install tools di kedua laptop

| Tool | Cara cek | Jika belum ada |
| --- | --- | --- |
| **Git** | `git --version` | Install dari https://git-scm.com/download/win (default saja) |
| **Node.js 20 LTS atau 22 LTS** | `node -v` dan `npm -v` | Install dari https://nodejs.org (pilih LTS). Jangan Node versi lama. |
| **VS Code** (atau editor lain) | — | Install dari https://code.visualstudio.com |
| **Browser Chrome/Edge** | — | Untuk menguji aplikasi & Lighthouse |
| **Agent AI** (Codex/Claude Code/Cursor/opencode, dll.) | — | Pastikan agent bisa membaca/menulis file di folder repo dan menjalankan perintah terminal (bukan hanya chat web) |

Langkah cek awal di PowerShell:

```powershell
git --version
node -v
npm -v
```

**Tips Windows:** jika muncul error `npm.ps1 cannot be loaded because running scripts is disabled`, jalankan sekali:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```
lalu tutup-buka PowerShell. Alternatif: gunakan Command Prompt atau Git Bash.

**GitHub CLI (opsional tapi membantu):** install `gh` dari https://cli.github.com lalu `gh auth login` — dengan ini agent bisa membuat Pull Request otomatis. Jika tidak dipasang, Anda bisa membuat PR lewat tombol di web GitHub (dijelaskan nanti).

**Login Git pertama kali** (jika belum pernah commit di laptop):
```powershell
git config --global user.name "Nama Anda"
git config --global user.email "email-anda@contoh.com"
```

### 1.2 Siapkan akun & layanan (cukup satu orang yang membuat, yang lain diberi akses)

1. **GitHub:** pastikan repo `mtaqinnaufal/desa-administrative` milik Anda. Undang teman: buka repo → **Settings → Collaborators → Add people** → masukkan username GitHub teman → kirim undangan → teman harus menerima lewat email/notifikasi GitHub. Pastikan repo **Public**.
2. **Supabase** (https://supabase.com): daftar/login gratis. Nanti buat 1 proyek (langkah 2.3). Catat: Project URL, anon key, service_role key, dan database password.
3. **Vercel** (https://vercel.com): daftar/login memakai akun GitHub. Nanti import repo (langkah 2.4).
4. **Kanal privat berdua:** WhatsApp/Discord chat pribadi untuk berbagi `.env.local` dan koordinasi. **Jangan menaruh kredensial di repo, PR, atau README.**
5. **Kanal pengiriman kredensial demo ke panitia:** nanti dicek di guidebook/`docs/CHECKLIST-PENGUMPULAN.md` (biasanya lewat form pengumpulan/WhatsApp narahubung). Siapkan sejak Hari 3.

> **Siapa pemilik akun?** Cukup satu orang yang menjadi "pemilik" proyek Supabase & Vercel. Orang lain tetap bisa mengerjakan semuanya secara lokal dengan `.env.local` yang sama dan branch GitHub masing-masing. Hanya pemilik yang perlu membuka dashboard Supabase/Vercel untuk mengubah pengaturan.

### 1.3 Tentukan siapa Track A dan siapa Track B

- **Track A** cocok untuk yang tidak keberatan membaca SQL dan mengatur database.
- **Track B** cocok untuk yang suka UI/UX dan mau mengatur scaffold, komponen, auth, rute.
- Jika bingung, pilih yang paling nyaman; keduanya tetap harus bisa menjalankan aplikasi dan mengetes alur di browser.

Catat keputusan ini (misal di chat): `Orang 1 = Track A, Orang 2 = Track B`.

### 1.4 Aturan main berdua (sepakat sejak awal)

1. **Jangan push langsung ke `main`.** Semua perubahan lewat branch + Pull Request (PR).
2. **Satu task = satu branch = satu sesi agent baru = satu PR.** Jangan menumpuk task dalam satu branch.
3. **Agent hanya mengedit file milik track-nya.** Jika butuh perubahan di file track lain, tulis di `docs/status/track-*.md` dan kabari lewat chat.
4. **Selalu `git checkout main && git pull` sebelum mulai task baru.** Saat akan membuka PR, `git fetch origin && git rebase origin/main`.
5. **Jangan pernah commit `.env.local` atau kredensial.** Jika tidak sengaja ter-commit: segera rotasi/ganti key di Supabase/Vercel.
6. **Jangan menjalankan `npm run seed` saat pasangan sedang demo/uji** — seed mengosongkan lalu mengisi ulang data. Kabari dulu di chat ("aku mau seed ya").
7. **Update status** tiap selesai task: agent sudah mengupdate `docs/status/track-a.md` atau `track-b.md` (maks 12 baris). Itu alat komunikasi utama antar-track.
8. **Deadline tidak bisa digeser.** Ikuti gate harian di `docs/plans/dev-split.md`; jangan menambah fitur di luar PRD sebelum semua fitur wajib selesai.

---

## 2. Hari 0 (22 Des) — Menyiapkan fondasi

Target akhir hari ini: repo terisi, Supabase + Vercel siap, scaffold + auth + shell + login berfungsi, database ter-seed, semua RPC + uji RLS lulus, dan **kedua track sudah merge ke `main`**.

### Step 1 — Isi repo kosong dengan template AXIS + PRD + paket kerja (dilakukan satu orang)

Buka PowerShell:

```powershell
cd D:\ProjectWorkspace
git clone https://github.com/mtaqinnaufal/desa-administrative.git
cd desa-administrative

# 1) Ambil template resmi AXIS (README + docs)
git clone --depth 1 https://github.com/axis-competition/submission-template.git _template
Copy-Item _template\README.md .\README.md -Force
New-Item -ItemType Directory -Force .\docs | Out-Null
Copy-Item _template\docs\* .\docs\ -Recurse -Force
Remove-Item _template -Recurse -Force

# 2) Salin paket kerja dari folder proyek lama (PRD, kontrak, split, prompt, status)
Copy-Item D:\ProjectWorkspace\laprakBASDAT\LombaWEB2\handoff\* . -Recurse -Force

# 3) Cek isi lalu commit & push
Get-ChildItem -Force
git add .
git commit -m "chore: inisialisasi repo LADESA (template AXIS, PRD, kontrak kerja)"
git push origin main
```

**Hasil yang harus terlihat di repo GitHub setelah refresh:** `README.md` (template AXIS), `AGENTS.md`, `HANDOFF.md`, `docs/CONTRACT.md`, `docs/CHECKLIST-PENGUMPULAN.md`, `docs/PANDUAN-PENGGUNAAN.md`, `docs/PANDUAN-DEVELOPMENT.md` (file ini), `docs/plans/2026-12-22-ladesa-prd.md`, `docs/plans/dev-split.md`, `docs/status/track-a.md`, `docs/status/track-b.md`, `prompts/track-a.md`, `prompts/track-b.md`.

> Jika `git clone` bilang "You appear to have cloned an empty repository", itu normal. Lanjutkan saja.

**Teman Anda** sekarang menjalankan:
```powershell
cd D:\ProjectWorkspace
git clone https://github.com/mtaqinnaufal/desa-administrative.git
cd desa-administrative
```
(Kedua orang bekerja di folder `desa-administrative` masing-masing, **bukan** di folder lama `LombaWEB2`.)

### Step 2 — Buat proyek Supabase (satu orang, ±5 menit)

1. Buka https://supabase.com/dashboard → **New project**.
2. Isi:
   - **Project name:** `ladesa` (bebas)
   - **Database Password:** buat password kuat, **catat** (dibutuhkan untuk `supabase link`; bisa di-reset nanti di Project Settings → Database).
   - **Region:** pilih yang terdekat, mis. **Southeast Asia (Singapore)**.
3. Tunggu ±1–2 menit sampai proyek siap.
4. Buka **Project Settings → API** (atau **Data API / API Keys**): catat:
   - **Project URL:** `https://<project-ref>.supabase.co` → `<project-ref>` adalah bagian sebelum `.supabase.co`.
   - **anon public key / publishable key** → untuk `*_ANON_KEY`.
   - **service_role key / secret key** → **RAHASIA**, hanya untuk `SUPABASE_SERVICE_ROLE_KEY` di `.env.local`. Jangan pernah ditaruh di kode frontend, `VITE_*`, chat publik, PR, atau commit.
   - Database password: catat untuk langkah CLI.
5. Tidak perlu mengubah apa pun di Authentication: seed nanti membuat akun demo dengan email sudah terkonfirmasi. Pastikan provider **Email** aktif (default aktif).

### Step 3 — Siapkan Vercel (satu orang, boleh menyusul setelah B1 merge)

1. Buka https://vercel.com → **Add New… → Project** → hubungkan GitHub → pilih repo `desa-administrative` → **Import**.
2. Pengaturan:
   - **Framework Preset:** Vite (terdeteksi otomatis)
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Buka **Environment Variables** dan tambahkan untuk Production, Preview, dan Development:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL Supabase |
| `VITE_SUPABASE_ANON_KEY` | anon public key Supabase |
| `VITE_DEMO_PASSWORD` | kata sandi demo yang Anda tentukan (sama dengan `.env.local`) |
| `VITE_PUBLIC_BASE_URL` | sementara `https://desa-administrative.vercel.app` (sesuaikan dengan domain produksi yang diberikan Vercel; tanpa slash di akhir) |

4. Klik **Deploy**. Deploy pertama mungkin masih error karena kode belum ada (B1 belum di-merge) — tidak masalah. Yang penting proyek Vercel sudah terhubung dan env sudah diisi. Setiap PR nanti otomatis mendapat **Preview URL**, dan setiap merge ke `main` otomatis deploy ke **Production**.

> **Jika belum punya domain final:** setelah deploy pertama berhasil, salin domain produksi yang diberikan Vercel (mis. `https://desa-administrative.vercel.app`), lalu perbarui env `VITE_PUBLIC_BASE_URL` di Vercel dan **Redeploy** agar QR surat mengarah ke domain yang benar.

### Step 4 — Siapkan nilai `.env.local` (berdua, setelah B1 menyediakan `.env.example`)

Tentukan kata sandi demo berdua (mis. hasil dari password generator, minimal 12 karakter). **Harus sama persis** di `.env.local` kalian berdua dan di env Vercel `VITE_DEMO_PASSWORD`.

Setelah PR **B1** di-merge (Step 6 di bawah), di **kedua laptop**:

```powershell
git checkout main
git pull
Copy-Item .env.example .env.local
code .env.local
```

Isi `.env.local` (nilai sama di kedua laptop):

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
VITE_DEMO_PASSWORD=<kata-sandi-demo>
VITE_PUBLIC_BASE_URL=http://localhost:5173

SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon-public-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
DEMO_PASSWORD=<kata-sandi-demo>
```

Lalu:
```powershell
npm install
```

**Cek penting:**
- `.env.local` **tidak boleh** muncul di `git status` (sudah di-ignore oleh `.gitignore` buatan B1). Jika muncul, jangan commit — perbaiki `.gitignore`.
- `DEMO_PASSWORD` harus sama dengan `VITE_DEMO_PASSWORD`; kalau beda, tombol masuk cepat akan gagal login setelah seed.
- Jangan mengirim isi `.env.local` ke grup umum; kirim lewat chat pribadi berdua.

### Step 5 — Alur kerja standar setiap task (berlaku untuk semua Step berikutnya)

Setiap kali mengerjakan satu task, lakukan urutan ini:

**A. Di terminal (sebelum membuka agent):**
```powershell
cd D:\ProjectWorkspace\desa-administrative
git checkout main
git pull
git checkout -b a/01-fondasi-db        # ganti sesuai nama branch di tabel task
```
(Nama branch persis ada di `docs/plans/dev-split.md` §2 dan di prompt masing-masing.)

**B. Buka sesi agent BARU** di folder repo, lalu **copy seluruh isi satu blok prompt** dari file:
- Track A: `prompts/track-a.md` → blok `Prompt A1`, `Prompt A2`, dst.
- Track B: `prompts/track-b.md` → blok `Prompt B1`, `Prompt B2`, dst.

Biarkan agent membaca sendiri `AGENTS.md`, `docs/CONTRACT.md`, status, dan bagian PRD yang ditunjuk. **Jangan menempel PRD penuh ke prompt.**

**C. Saat agent selesai**, ia akan commit, push branch, dan (jika `gh` terpasang) membuka PR. Jika belum ada PR, buka halaman repo di GitHub → akan muncul tombol **"Compare & pull request"** untuk branch barusan → klik → isi judul sesuai task (mis. `[A1] fondasi DB`) → **Create pull request**.

**D. Review PR (5–10 menit):**
1. Buka tab **Files changed**: pastikan tidak ada file `.env.local`/kredensial, dan file yang diubah sesuai kepemilikan track.
2. Buka tab **Checks**: tunggu CI (lint, typecheck, test, build) hijau. Jika merah, klik detail error lalu minta agent memperbaiki dengan **Prompt Re-anchor** (lihat §7 panduan ini).
3. Untuk task UI, buka tautan **Preview Vercel** yang muncul di komentar PR (atau jalankan `npm run dev` di laptop) dan coba halaman yang berubah.
4. Untuk task Track A (SQL/RPC), cek ringkasan `npm run test:rls` di body PR dan baca diff migrasi dengan lebih teliti.

**E. Merge:** setelah CI hijau dan Anda setuju → tombol **Squash and merge** → **Confirm squash and merge** → **Delete branch** (opsional). Lalu di laptop **kedua orang**:
```powershell
git checkout main
git pull
```
Hapus branch lokal bila perlu: `git branch -d a/01-fondasi-db`.

**F. Kabari pasangan** (1–2 kalimat di chat): "B1 sudah merge, silakan pull & npm install" atau "A2 sudah merge, RPC siap".

> **Tips review cepat:** di VS Code / terminal bisa lihat ringkasan file yang berubah: `git diff --stat main...HEAD` (di branch task). Jangan minta agent mencetak seluruh file; cukup tanya file mana yang berubah dan hasil test.

### Step 6 — B1: Scaffold & toolchain (Track B — KERJAKAN PALING AWAL)

**Kenapa penting:** B1 membuat `package.json`, dependency, `.env.example`, dan konfigurasi build. Tanpa B1, Track A belum bisa menjalankan `npm install`, seed, dan uji RLS. Jadi B1 harus selesai dan di-merge **secepatnya (target 60–90 menit)**.

**Yang dilakukan Orang 2 (Track B):**
1. Buat branch: `git checkout main && git pull && git checkout -b b/01-scaffold`
2. Buka sesi agent baru → copy blok **Prompt B1** dari `prompts/track-b.md`.
3. Agent menulis scaffold, dependency, `.env.example`, `src/types/domain.ts`, CI, `vercel.json`, dll., lalu menjalankan `npm install`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, update `docs/status/track-b.md`, commit, push, buka PR.
4. Review: pastikan `package.json` memuat semua dependency & script sesuai kontrak, `.env.example` ada, CI hijau, `vercel.json` ada. Merge (Squash).
5. Kabari Track A: "B1 merged".

**Yang dilakukan Orang 1 (Track A) sementara B1 dikerjakan:**
- Mulai **A1** (Step 7) di branch `a/01-fondasi-db`: agent boleh langsung menulis file migrasi SQL, skrip seed, dan skrip test karena itu tidak membutuhkan `package.json` sampai tahap menjalankan. Setelah B1 merge, di laptop Track A jalankan `git fetch origin && git rebase origin/main` (atau merge `origin/main`), lalu `npm install`, siapkan `.env.local` (Step 4), dan lanjutkan menjalankan seed/test.

**Yang dilakukan berdua setelah B1 merge:** ikuti **Step 4** di atas (`git pull`, `npm install`, buat `.env.local`), lalu coba `npm run dev` — harus tampil halaman placeholder LADESA tanpa error.

### Step 7 — A1: Fondasi database, RLS, seed, uji RLS dasar (Track A)

**Yang dilakukan Orang 1:**
1. Branch (kalau belum): `git checkout -b a/01-fondasi-db` dari `main` terbaru (setelah B1 merge, rebase dulu).
2. Copy blok **Prompt A1** dari `prompts/track-a.md` ke sesi agent baru.
3. Agent menulis migrasi di `supabase/migrations/`, `scripts/seed.ts`, `scripts/test-rls.ts`, `src/types/database.types.ts`, lalu menjalankan penerapan migrasi, seed, dan uji RLS.
4. **Sekali saja, hubungkan Supabase CLI di laptop Track A** (jika belum):
   ```powershell
   npx supabase login
   npx supabase link --project-ref <project-ref>
   ```
   - `login` membuka browser untuk otorisasi.
   - `link` meminta database password yang dicatat di Step 2.
   - Project ref = bagian `<project-ref>` pada URL `https://<project-ref>.supabase.co`.
5. Terapkan migrasi (dari root repo, dengan `.env.local` sudah ada):
   ```powershell
   npm run db:push
   ```
   Jika ada pertanyaan konfirmasi, jawab `Y`. Jika `db:push` gagal karena alasan jaringan/CLI, lihat bagian **Masalah umum** (§8): alternatifnya tempel isi file migrasi satu per satu (urut nama file) di **Supabase Dashboard → SQL Editor → New query → Run**.
6. Isi data contoh:
   ```powershell
   npm run seed
   ```
   Harapan: muncul ringkasan jumlah data (rw, rt, profil, surat, pengaduan, bansos, aset, audit, dll.) tanpa error dan tanpa mencetak password.
7. Jalankan uji RLS dasar:
   ```powershell
   npm run test:rls
   ```
   Harapan: daftar PASS/FAIL dengan semua PASS dan exit code 0.
8. Cek cepat di Supabase Dashboard → **Table Editor**: tabel `surat_pengajuan`, `pengaduan`, `bansos_program`, `aset`, `profiles` terisi; di **Authentication → Users** ada 7 akun demo (`warga1@ladesa.demo`, dst.).
9. Jalankan `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test`; update status; commit; push; buka PR; review & merge.

**Jika `.env.local` belum lengkap:** jangan mengarang kredensial. Catat blocker di `docs/status/track-a.md`, minta pemilik proyek Supabase melengkapi `.env.local` (kirim privat), lalu jalankan ulang.

**Definisi selesai A1:** migrasi terpasang, seed berhasil, `npm run test:rls` lulus untuk uji baca/tolak tulis, PR merged.

### Step 8 — B2: Design system, komponen workflow, lib bersama (Track B)

**Yang dilakukan Orang 2:**
1. `git checkout main && git pull && git checkout -b b/02-ui-shared`
2. Copy blok **Prompt B2** dari `prompts/track-b.md`.
3. Agent membuat: komponen UI dasar (`Button`, `Field`, `Input`, `Textarea`, `Select`, `Checkbox`, `Card`, `Badge`, `Alert`, `Skeleton`, `Dialog`, `ConfirmDialog`), komponen workflow (`StatusBadge`, `SlaBadge`, `Timeline`, `ApprovalPanel`, `PageHeader`, `EmptyState`, `ErrorState`, `StatCard`), lib (`auth.tsx`, `format.ts`, `status.ts`, `sla.ts`, `errors.ts`, `query.ts`), dan unit test Vitest.
4. Jalankan `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`; update status; commit; push; buka PR; review & merge.
5. Kabari Track A: "B2 merged — komponen & useAuth siap".

**Cek review:** pastikan `src/components/ui/index.ts`, `src/components/workflow/index.ts`, dan `src/lib/auth.tsx` mengekspor semua yang dijanjikan `docs/CONTRACT.md` §8. Pastikan `ApprovalPanel` memetakan modul `aset` ke RPC `aksi_peminjaman` (bukan `aksi_aset`).

### Step 9 — A2: Semua RPC + statistik + uji RLS lengkap (Track A)

**Prasyarat:** B1 sudah merged (punya `npm install` + `.env.local`), A1 sudah merged. B2/B3 belum wajib untuk A2 karena A2 hanya SQL.

**Yang dilakukan Orang 1:**
1. `git checkout main && git pull && git checkout -b a/02-rpc`
2. Copy blok **Prompt A2** dari `prompts/track-a.md`.
3. Agent menambah migrasi berisi semua RPC (ajukan, aksi, revisi, batal, kelola program/aset, penyaluran, pinjam/kembali, ketersediaan_aset, verifikasi_surat, lacak_pengajuan, layanan_publik, program_bansos_publik, aset_publik, statistik_publik, statistik_wilayah, statistik_dasbor), melengkapi `scripts/test-rls.ts`, dan meregenerasi types.
4. Terapkan migrasi baru:
   ```powershell
   npm run db:push
   npm run seed
   npm run test:rls
   ```
   Harapan: semua kasus uji PASS, termasuk isolasi wilayah, catatan wajib, kuota penuh, stok bentrok, nomor surat unik, akses anon tanpa PII. Jika skrip uji meninggalkan data uji, jalankan `npm run seed` lagi sebelum demo.
5. `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test`; update status (cantumkan ringkasan PASS/FAIL); commit; push; buka PR; review diff migrasi & merge.

> **Catatan data bersama:** setelah A2 merged, **kedua orang** sebaiknya menjalankan `git pull`, `npm run seed`, dan `npm run test:rls` di laptop masing-masing untuk memastikan lingkungan sama (memakai proyek Supabase yang sama). Koordinasikan waktunya agar tidak seed bersamaan.

### Step 10 — B3: Auth, router, guard, RoleShell/PublicLayout, login + masuk cepat (Track B)

**Prasyarat:** B1 & B2 merged.

**Yang dilakukan Orang 2:**
1. `git checkout main && git pull && git checkout -b b/03-auth-shell-router`
2. Copy blok **Prompt B3** dari `prompts/track-b.md`.
3. Agent membuat `src/app/{router,guards,navigation}.tsx`, `src/layouts/{RoleShell,PublicLayout}.tsx`, `src/features/auth/**` (`/masuk` dengan form + 4 tombol masuk cepat), placeholder `/app` dan `/admin`, halaman 404, serta merangkai `App.tsx`.
4. Coba di lokal: `npm run dev` → buka `http://localhost:5173` → klik tombol masuk cepat **Warga**, **Admin RT**, **Admin RW**, **Admin Pusat** (memakai password dari `.env.local`); pastikan diarahkan ke `/app`, `/admin`, `/admin`, `/pusat` (catatan: `/pusat` masih 404 sampai A5 selesai — itu wajar; untuk sementara login Pusat akan mendarat di halaman 404 yang punya tautan). Coba juga logout dan buka `/app` tanpa login → harus diarahkan ke `/masuk`.
5. `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`; update status ("`withShell`, `withPublic`, `ApprovalPanel`, dll siap"); commit; push; buka PR; review & merge.

**Cek review cepat:** buka `/masuk` di lebar 360px (DevTools mode ponsel) — tidak boleh ada scroll horizontal; coba login hanya dengan keyboard (Tab & Enter).

### Step 11 — Uji Gate 1 bersama (akhir Hari 0)

Lakukan berdua (satu orang cukup, yang lain mengamati lewat share screen atau masing-masing di laptopnya):

```powershell
git checkout main
git pull
npm install
npm run db:push      # hanya jika ada migrasi baru
npm run seed
npm run test:rls
npm run dev
```

Checklist Gate 1:
- [ ] Aplikasi terbuka di `http://localhost:5173` tanpa error konsol merah.
- [ ] Login 4 akun via tombol masuk cepat berhasil (Pusat boleh mendarat di 404 sementara karena `/pusat` menyusul di A5 — catat sebagai hal yang diharapkan).
- [ ] Logout mengunci `/app` dan `/admin` (dialihkan ke `/masuk`).
- [ ] `npm run test:rls` semua PASS.
- [ ] `npm run build` sukses.
- [ ] Preview Vercel dari PR terakhir bisa dibuka.
- [ ] Bila ada yang belum merge, selesaikan dulu sebelum tidur; jika waktunya mepet, ikuti prioritas di `docs/plans/dev-split.md` §7.

**Update status masing-masing** dan sepakati jam mulai Hari 1 (mis. 08.00 WIB).

---

## 3. Hari 1 (23 Des) — Modul pertama: Surat & Pengaduan

Target akhir hari: **Surat + verifikasi publik** dan **Pengaduan + dasbor Warga** sudah merge dan bisa didemokan di preview Vercel. Mulai pagi dengan berdua menjalankan `git checkout main && git pull && npm install`.

### Step 12 — A3: Modul Surat + Verifikasi Publik (Track A)

**Prasyarat:** B1, B2, B3 sudah merged di `main` (komponen UI/workflow, `withShell`, `withPublic`, `useAuth`, `ApprovalPanel` tersedia). Jika B3 belum merge, kerjakan bagian yang tidak bergantung dulu (kerangka form/print) lalu rebase setelah B3 merge.

**Yang dilakukan Orang 1:**
1. `git checkout main && git pull && git checkout -b a/03-surat-verifikasi`
2. Copy blok **Prompt A3** dari `prompts/track-a.md` ke sesi agent baru.
3. Setelah agent selesai & membuka PR: review, lalu uji manual di lokal (`npm run dev`) atau preview Vercel dengan skenario berikut.

**Uji manual Surat (lakukan di lokal dulu):**
1. Login **Warga** (`warga1@ladesa.demo`) lewat tombol masuk cepat → buka `/app/surat` → klik buat pengajuan → `/app/surat/baru`.
2. Pilih jenis **SKD (Surat Keterangan Domisili)** → pastikan daftar persyaratan tampil → coba submit tanpa mencentang konfirmasi/field kosong → harus muncul pesan error per field + ringkasan, tidak ada data tersimpan.
3. Isi lengkap + centang konfirmasi → kirim → diarahkan ke detail `/app/surat/:id` yang menampilkan status **Menunggu Verifikasi RT**, kode resi `LDS-SRT-YYMM-XXXXXX`, badge SLA, dan linimasa.
4. Logout → login **Admin RT 001** (`admin.rt001@ladesa.demo`) → buka `/admin/antrean` → klik pengajuan tadi → `/admin/surat/:id` → klik **Setujui** → konfirmasi. Status jadi `Menunggu Verifikasi RW`. (Coba juga tombol **Minta Revisi** dengan catatan <10 karakter → harus ditolak; catatan ≥10 berhasil.)
5. Logout → login **Admin RW 01** (`admin.rw01@ladesa.demo`) → setujui pengajuan tadi.
6. Logout → login **Admin Pusat** (`admin.pusat@ladesa.demo`) → buka `/pusat/antrean` atau `/pusat/surat` → klik pengajuan → setujui. Status menjadi **Surat Terbit**; nomor surat tampil berformat `DS-SM/SKD/2026/0001` (urutan sesuai data), kode verifikasi `VRF-XXXX-XXXX`.
7. Logout → login **Warga** lagi → buka `/app/surat/:id` → klik **Cetak / Unduh** (`/app/surat/:id/cetak`) → cek tampilan A4 (kop desa, isi surat, nama penanda tangan, QR, kode verifikasi, penanda “Contoh Dokumen Simulasi LADESA”) → klik tombol Cetak → di dialog print pilih “Save as PDF” dan cek hasilnya tidak terpotong.
8. Buka `/verifikasi/VRF-...` (klik QR atau ketik kode di `/verifikasi`) di **jendela Incognito** → harus tampil jenis surat, nomor, tanggal terbit, desa, dan **nama disamarkan** (mis. `B*** S******`), **tanpa NIK/alamat**. Coba kode ngawur → pesan “tidak ditemukan” netral.
9. **Uji revisi:** buat surat baru sebagai Warga → login Admin RT → pilih **Minta Revisi** dengan catatan (mis. “Mohon lengkapi lama menetap”) → login Warga → di detail muncul catatan + form revisi → perbaiki & kirim → status kembali **Menunggu Verifikasi RT**, tenggat SLA baru.
10. **Uji tolak & batal:** buat surat baru → Admin RT **Tolak** dengan catatan → status final Ditolak, warga tidak bisa edit lagi. Buat satu lagi → Warga klik **Batalkan** → konfirmasi → status Dibatalkan.
11. **Uji isolasi wilayah:** login `admin.rt003@ladesa.demo` (RT 003) → `/admin/antrean` tidak boleh menampilkan pengajuan RT 001; jika membuka URL `/admin/surat/<id-RT001>` harus muncul “tidak ditemukan/akses ditolak”. Login `warga2@ladesa.demo` tidak boleh melihat surat milik `warga1`.
12. Cek `/pusat/surat` (login Pusat): filter status, jenis, tanggal, pencarian nama/kode resi/kode verifikasi berfungsi.
13. Cek tampilan ponsel (DevTools 360×800): tidak ada scroll horizontal, tombol cetak/aksi tetap bisa ditekan.

Jika semua beres → merge PR. Jika ada bug di file Track A, minta perbaikan lewat prompt re-anchor/fix; jika bug di komponen shared Track B, catat di status & kabari Orang 2.

### Step 13 — B4: Modul Pengaduan + Finalisasi Dasbor Warga (Track B)

**Prasyarat:** A1 & A2 sudah merged (tabel `pengaduan`, RPC `ajukan_pengaduan`, `aksi_pengaduan`, `kirim_revisi`, `batalkan_pengajuan`, bucket Storage `pengaduan-foto` tersedia). B2/B3 sudah merged.

**Yang dilakukan Orang 2:**
1. `git checkout main && git pull && git checkout -b b/04-pengaduan`
2. Copy blok **Prompt B4** dari `prompts/track-b.md`.
3. Setelah agent selesai & membuka PR, uji manual:

**Uji manual Pengaduan & Dasbor Warga:**
1. Login **Warga** → buka `/app`: tampil sapaan, kartu ringkasan per modul (minimal Pengaduan sudah terhitung), pintasan buat pengajuan.
2. Buka `/app/pengaduan/baru` → coba kirim kosong → error validasi per field. Isi kategori “Infrastruktur”, judul 5–100 karakter, deskripsi 20–2000 karakter, patokan lokasi opsional → **tanpa foto** → kirim → muncul detail dengan kode resi `LDS-ADU-...`, status Menunggu Verifikasi RT.
3. Buat pengaduan kedua **dengan foto** JPG/PNG kecil (<2 MB) → pastikan unggah berhasil dan foto tampil di detail. Coba pilih file >2 MB atau tipe tidak didukung → harus ditolak sebelum terkirim dengan pesan jelas.
4. Logout → login **Admin RT 001** → `/admin/antrean` atau `/admin/pengaduan/:id` → coba klik **Setujui** tanpa menulis tanggapan → harus ditolak; tulis tanggapan ≥10 karakter → berhasil. Lakukan juga **Minta Revisi** dengan tanggapan.
5. Login **Admin RW 01** → setujui dengan tanggapan → lanjut **Admin Pusat** → setujui dengan tanggapan → status **Selesai**, tanggapan akhir terlihat.
6. Login Warga → detail pengaduan menampilkan semua tanggapan tiap tahap di linimasa; coba revisi (jika ada yang diminta revisi) dan batal (buat pengaduan baru lalu Batalkan) → status Dibatalkan.
7. **Uji privasi foto:** salin URL signed foto / path file; buka di Incognito tanpa login → harus gagal/tidak bisa diakses. Login `warga2@ladesa.demo` → tidak boleh melihat pengaduan/foto milik `warga1`.
8. **Uji dasbor Warga:** setelah ada pengajuan berstatus `revisi` (minta Admin RT minta revisi salah satu), login Warga buka `/app` → daftar “Perlu Revisi” menampilkan item tersebut dengan tautan ke detail yang benar.
9. Cek responsif 360px & keyboard-only untuk form pengaduan.

Merge PR bila lulus. Update status.

### Step 14 — Uji Gate 3 bersama (akhir Hari 1)

```powershell
git checkout main
git pull
npm install
npm run seed        # kabari pasangan dulu; jangan barengan
npm run test:rls
npm run dev
```

Checklist:
- [ ] Surat: ajukan → RT → RW → Pusat → terbit → cetak A4 → QR → verifikasi publik (Incognito) berhasil.
- [ ] Pengaduan: tanpa foto & dengan foto, tanggapan wajib tiap tahap, selesai, revisi, batal berhasil.
- [ ] Foto pengaduan tidak dapat diakses anon.
- [ ] `/app` dasbor Warga menampilkan ringkasan & daftar revisi dengan tautan benar.
- [ ] `npm run test:rls`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test` lulus.
- [ ] Deploy preview/production Vercel bisa dibuka.

Jika Hari 1 meleset lebih dari 2 jam, lihat **cut list** di `docs/plans/dev-split.md` §7 (potong P2 lebih dulu, jangan potong RLS/4 modul/chain approval).

---

## 4. Hari 2 (24 Des) — Bansos, Aset, Dasbor Pusat, Portal Publik & Antrean

Target akhir hari: **4 modul lengkap**, portal publik, dasbor/antrean admin, dasbor Pusat — semua rute di `docs/CONTRACT.md` §4 (minus P2) sudah ada. Mulai dengan `git pull` berdua.

Urutan paralel:
1. **A4 Bansos** (Orang 1) dan **B5 Aset** (Orang 2) dikerjakan bersamaan.
2. Setelah salah satu selesai & merge: **A5 Dasbor Pusat** (Orang 1) dan **B6 Portal Publik + Antrean** (Orang 2).
3. Catatan: `/pusat` (landing Admin Pusat) baru ada setelah A5 merge. Sebelum itu login Pusat masih 404 — jangan panik.

### Step 15 — A4: Modul Bansos (Track A)

1. `git checkout main && git pull && git checkout -b a/04-bansos`
2. Copy blok **Prompt A4** dari `prompts/track-a.md`.
3. Setelah PR dibuat, uji manual:

**Uji manual Bansos:**
1. Login **Admin Pusat** → `/pusat/bansos` → buat program baru: nama, kategori, deskripsi, syarat (minimal 1 baris), kuota (mis. 2), periode mulai–selesai yang mencakup hari ini, lalu simpan. Program tampil di daftar dengan status buka/tutup dan kuota 0/2.
2. Coba **Ubah** program yang sudah punya pendaftaran → harus ditolak/dikunci (`PROGRAM_TERKUNCI`). Coba juga **Tutup** lalu login warga → tombol daftar nonaktif dengan penjelasan.
3. Buka kembali program → login **Warga** (`warga1`) → `/app/bansos` → pilih program → `/app/bansos/:programId/daftar` → isi alasan (20–1000), penghasilan, tanggungan, kondisi khusus opsional → kirim → muncul pendaftaran status Menunggu Verifikasi RT dengan kode `LDS-BNS-...`. Coba daftar lagi di program yang sama → harus ditolak (`SUDAH_MENDAFTAR`).
4. Login **Admin RT 001** → `/admin/bansos/:id` (dari antrean) → setujui; login **Admin RW 01** → setujui; login **Admin Pusat** → setujui → status **Disetujui**.
5. **Uji kuota:** buat program kuota 1 (atau pakai program yang hampir penuh dari seed), setujui satu pendaftaran sampai `disetujui`, lalu coba setujui pendaftaran lain di program yang sama → harus gagal dengan pesan “Kuota program sudah terpenuhi” (pendaftaran tetap `menunggu_pusat`, bisa ditolak/diminta revisi).
6. Pada pendaftaran berstatus `disetujui`, login Pusat → `/admin/bansos/:id` → panel **Catat Penyaluran**: coba tanggal di masa depan → ditolak; isi tanggal hari ini & catatan opsional → simpan → status **Tersalurkan**.
7. Uji Minta Revisi (catatan ≥10) → login Warga → detail `/app/bansos/pengajuan/:id` → kirim revisi → status kembali ke tahap peminta. Uji Tolak & Batalkan.
8. Cek `/pusat/bansos/:programId`: daftar pendaftar + filter status + ringkasan kuota + tautan ke `/admin/bansos/:id`. Cek `/app/bansos` menampilkan status kuota terisi/total.
9. Cek tampilan ponsel & keyboard. Merge PR bila lulus.

### Step 16 — B5: Modul Peminjaman Aset (Track B)

1. `git checkout main && git pull && git checkout -b b/05-aset`
2. Copy blok **Prompt B5** dari `prompts/track-b.md`.
3. Setelah PR dibuat, uji manual:

**Uji manual Aset:**
1. Login **Warga** → `/app/aset` → katalog aset aktif tampil (nama, kategori, deskripsi, stok, kondisi). Aset stok 0/nonaktif tidak bisa diajukan (tombol nonaktif/tidak muncul).
2. Buka `/app/aset/baru` → pilih aset berstok, isi jumlah, tanggal mulai & selesai (coba selesai < mulai → error; tanggal lewat → error; keperluan <10 karakter → error). Setelah aset & tanggal dipilih, tampil **ketersediaan real-time** dari RPC `ketersediaan_aset` (stok total, terpakai, tersedia). Coba jumlah melebihi tersedia → tombol kirim diblokir/pesan jelas.
3. Kirim pengajuan valid → status Menunggu Verifikasi RT, kode `LDS-ASET-...`.
4. Login **Admin RT 001** → `/admin/aset/:id` → setujui; login **Admin RW 01** → setujui; login **Admin Pusat** → setujui → status **Disetujui**.
5. **Uji bentrok stok:** buat dua pengajuan untuk aset & rentang tanggal yang sama dengan jumlah yang totalnya melebihi stok (atau gunakan data seed yang beririsan), setujui salah satu sampai `disetujui`, lalu coba setujui yang lain di tahap Pusat → harus ditolak dengan pesan jumlah tersedia (`STOK_TIDAK_CUKUP`).
6. Pada status `disetujui`, login Pusat → klik **Tandai Dipinjam** → status **Dipinjam**, tanggal ambil terisi otomatis. Lalu klik **Tandai Dikembalikan** → coba catatan kosong/<5 karakter → ditolak; isi catatan kondisi ≥5 karakter → status **Dikembalikan**, tanggal kembali terisi.
7. Cek indikator **“Terlambat dikembalikan”** pada data seed yang statusnya `dipinjam` dan `tanggal_selesai` sudah lewat (tampil di daftar admin/Pusat).
8. Login Pusat → `/pusat/aset`: buat aset baru, ubah, nonaktifkan, aktifkan kembali; daftar semua peminjaman + filter status + pencarian + aksi cepat jika tersedia.
9. Uji Minta Revisi (warga bisa ubah jumlah/tanggal lewat form revisi) → status kembali ke tahap peminta; uji Tolak & Batalkan. Cek `/app/aset/:id` menampilkan semua info & linimasa.
10. Cek tampilan ponsel & keyboard. Merge PR bila lulus.

### Step 17 — A5: Dasbor Analitik Admin Pusat (Track A)

1. `git checkout main && git pull && git checkout -b a/05-dasbor-pusat`
2. Copy blok **Prompt A5** dari `prompts/track-a.md`.
3. Uji manual:
   - Login **Admin Pusat** → sekarang langsung mendarat di `/pusat` (bukan 404 lagi).
   - Cocokkan beberapa angka dengan data: total pengajuan per modul, menunggu tahap Pusat, terlambat aktif, selesai, rata-rata waktu proses, tingkat persetujuan (bisa dibandingkan dengan query SQL di Supabase SQL Editor atau dengan `statistik_dasbor()` di SQL Editor: `select statistik_dasbor();`).
   - Grafik tren 30 hari & distribusi status tampil; tabel beban kerja 4 RT + 2 RW menampilkan total, menunggu, rata-rata respons; daftar terlambat aktif & aktivitas terbaru bisa diklik menuju `/admin/{modul}/:id`.
   - Jalankan `npm run seed` lalu refresh `/pusat` → angka berubah sesuai data baru (bukti tidak hardcode).
   - Cek kosong/error state (mis. matikan jaringan sebentar → muncul error + tombol coba lagi), cek 360px & 1440px, dan pastikan ada ringkasan teks/tabel untuk grafik (aksesibilitas).
4. Merge PR bila lulus.

### Step 18 — B6: Portal Publik + Antrean/Dasbor Admin RT–RW & Pusat (Track B)

**Prasyarat:** A2 merged (RPC publik/statistik), A5 sudah merged atau segera (untuk `/pusat` landing). Jika A5 belum merge, B6 tetap bisa dikerjakan; rute `/pusat` baru aktif setelah A5.

1. `git checkout main && git pull && git checkout -b b/06-publik-antrean`
2. Copy blok **Prompt B6** dari `prompts/track-b.md`.
3. Uji manual (gunakan jendela **Incognito** untuk halaman publik):
   - `/` beranda: identitas Desa Sumbermakmur, 4 layanan, statistik agregat dari data seed (total, final sukses, rata-rata, tingkat persetujuan, pengaduan per kategori), daftar program bansos + kuota, katalog aset, CTA masuk.
   - `/layanan`: penjelasan 4 layanan, 6 jenis surat + persyaratan, alur, SLA 24/24/48 jam.
   - `/bansos`: daftar program (buka/tutup, periode, kuota terisi/total, syarat).
   - `/aset`: katalog aset publik tanpa data peminjam.
   - `/lacak`: masukkan kode resi salah satu pengajuan (surat/pengaduan/bansos/aset) → tampil jenis layanan, status, linimasa tanpa nama/NIK/alamat/catatan/pelaku. Coba kode acak → pesan netral. Buka `/lacak/LDS-SRT-...` langsung lalu refresh (F5) → harus tetap tampil (SPA rewrite).
   - Login **Admin RT 001** → `/admin`: kartu Menunggu Tindakan Saya (rincian per modul), Mendekati Tenggat, Terlambat, Selesai 30 hari; `/admin/antrean`: daftar gabungan 4 modul, filter modul/status, pencarian nama/kode resi, urut tenggat terdekat; item mengarah ke `/admin/{modul}/:id`.
   - Login **Admin RW 01** → `/admin` & `/admin/antrean` hanya lingkup RW 01 (tidak melihat data RW 02). Uji juga `admin.rt003`, `admin.rw02` untuk isolasi.
   - Login **Admin Pusat** → `/pusat/antrean`: semua modul tahap Pusat, filter & pencarian, tautan detail berfungsi.
   - Cek tampilan kartu di ponsel (tanpa tabel melebar/horizontal scroll), keyboard-only, state kosong/error.
4. Merge PR bila lulus.

### Step 19 — Uji Gate 5 bersama (24 Des malam)

```powershell
git checkout main
git pull
npm install
npm run test:rls
npm run seed
npm run dev
```

Checklist:
- [ ] Semua rute di `docs/CONTRACT.md` §4 ada (kecuali P2 `/admin/riwayat`, `/pusat/riwayat`, `/app/profil`).
- [ ] Login 4 peran mendarat di halaman yang benar (`/app`, `/admin`, `/admin`, `/pusat`).
- [ ] Ketiga modul lain bisa diakses dari menu/nav RoleShell.
- [ ] Portal publik & lacak berfungsi di Incognito.
- [ ] Isolasi wilayah masih benar (uji cepat RT 001 vs RT 003, RW 01 vs RW 02; `npm run test:rls` PASS).
- [ ] `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test` lulus; Vercel production terbaru sudah ter-deploy dari `main`.
- [ ] Seed ulang dilakukan terakhir agar data demo bersih.

**Malam 24 Des — mulai deliverable non-kode (jangan menunggu 25 Des!):**
- Orang 1: mulai menyusun draf bagian teknis PDF (arsitektur, RLS, hasil uji) dan mengumpulkan tangkapan layar desktop.
- Orang 2: mulai menyusun draf bagian UI/UX + tangkapan layar ponsel + skrip video.

---

## 5. Hari 3 (25 Des) — QA, rilis, dan pengumpulan

**Target:** semua kode beku dan ter-deploy sebelum pukul 16.00; dokumen & video selesai sebelum 18.00; **terkirim sebelum 20.00 WIB** (masih ada cadangan 4 jam sampai deadline resmi 23.59 WIB).

Contoh pembagian waktu:
- 08.00–11.00: A6 (Orang 1) & B7 (Orang 2) paralel + perbaikan bug.
- 11.00–12.30: merge semua perbaikan, deploy final, `npm run test:rls`, `npm run seed`, verifikasi produksi.
- 12.30–15.30: menyelesaikan PDF ringkasan & merekam/mengunggah video.
- 15.30–17.00: finalisasi README, kirim kredensial demo ke panitia, cek semua tautan Incognito, submit.
- 17.00–20.00: buffer perbaikan bila ada temuan; **jangan menunggu sampai 23.59**.

### Step 20 — A6: QA & hardening backend/RLS (Track A)

1. `git checkout main && git pull && git checkout -b a/06-qa-backend`
2. Copy blok **Prompt A6** dari `prompts/track-a.md`.
3. Agent menambah uji konkurensi & kasus RLS yang belum ada, memperbaiki bug file Track A, dan menulis `docs/testing/RLS-REPORT.md`.
4. Jalankan di laptop:
   ```powershell
   npm run db:push
   npm run seed
   npm run test:rls
   npm run lint; npm run typecheck; npm run build; npm run test
   ```
5. Review laporan RLS dan hasil test; merge PR.
6. Setelah merge, A6 sebaiknya tetap siaga sampai rilis untuk memperbaiki temuan backend (gunakan prompt fix di sesi baru).

### Step 21 — B7: QA frontend, aksesibilitas, responsif, README (Track B)

1. `git checkout main && git pull && git checkout -b b/07-qa-rilis`
2. Copy blok **Prompt B7** dari `prompts/track-b.md`.
3. Agent memperbaiki temuan keyboard/fokus/kontras/responsif/loading-error di file Track B, menjalankan Lighthouse di `/`, `/masuk`, `/app`, `/admin`, menguji deep link SPA di Vercel, dan mengisi `README.md` mengikuti template AXIS.
4. Review README hasil agent: pastikan **tidak ada kata sandi**, akun demo berisi email + peran + wilayah, tautan live/repo/video terisi (atau placeholder yang jelas bila belum ada), bagian lisensi & tim terisi.
5. Merge PR.

### Step 22 — QA manual akhir (uji T-01…T-18, lakukan berdua)

Gunakan aplikasi yang sudah ter-deploy di Vercel Production (bukan hanya lokal), data seed, dan jendela Incognito. Detail lengkap tiap skenario ada di PRD §4.11; ini cara ringkas mengujinya:

| ID | Cara menguji | Fokus |
| --- | --- | --- |
| T-01 | Login 4 akun via form & tombol cepat, refresh, logout, buka rute terlarang | sesi & guard |
| T-02 | Login Warga 1, buka URL detail pengajuan milik Warga 2; coba query API langsung dengan token Warga 1 | isolasi warga |
| T-03 | Login Admin RT 001, akses pengajuan RT 003 lewat URL/antrean; lalu akses RT 001 | isolasi RT |
| T-04 | Login Admin RW 01, akses data RW 02; lalu data RW 01 | isolasi RW |
| T-05 | Tanpa login (Incognito), coba buka data lewat URL aplikasi & pastikan hanya RPC publik yang berhasil; `npm run test:rls` menguji ini otomatis | akses anon |
| T-06 | Verifikasi surat valid (kode dari surat terbit), kode salah, kode acak; periksa nama disamarkan & tidak ada NIK/alamat | privasi verifikasi |
| T-07 | Lacak kode resi tiap modul & kode acak; pastikan tanpa identitas/pelaku/catatan | privasi lacak |
| T-08 | Alur surat bahagia, revisi RW, tolak RT, batal; buat 2 surat lalu setujui berurutan; cek nomor unik; cetak A4 & pindai QR | surat |
| T-09 | Pengaduan tanpa/dengan foto, file >2MB/format salah, tanggapan kosong, akses foto tanpa login | pengaduan |
| T-10 | Program tutup, daftar ganda, kuota penuh, coba approval ganda (dua tab) | bansos |
| T-11 | Stok kurang di awal, bentrok saat approval akhir, kembali tanpa catatan, item lewat tanggal selesai | aset |
| T-12 | Lihat badge SLA pada item seed: tepat waktu, mendekati, terlambat; item `revisi` tidak punya SLA aktif; setelah kirim revisi tenggat baru | SLA |
| T-13 | Bandingkan angka dasbor `/pusat`, `/admin`, dan statistik publik dengan data/query SQL `select statistik_dasbor();` dll. | konsistensi angka |
| T-14 | Submit form kosong/tidak valid di semua modul; cek pesan per field + ringkasan + fokus ke error pertama | validasi |
| T-15 | Navigasi keyboard-only pada alur utama; cek lebar 360, 768, 1440 tanpa horizontal scroll | aksesibilitas & responsif |
| T-16 | Lighthouse (Chrome DevTools → Lighthouse → Accessibility) di `/`, `/masuk`, `/app`, `/admin`; target ≥ 90 | aksesibilitas |
| T-17 | Cetak surat A4 (Save as PDF) tidak terpotong; pindai QR dari layar → membuka `/verifikasi/{kode}` domain produksi | cetak & QR |
| T-18 | Buka semua tautan (live, repo, video, PDF) di Incognito; refresh rute dalam `/verifikasi/...`, `/lacak/...`, `/app/...`, `/pusat` | rilis |

Catat temuan di chat; bagi perbaikan sesuai pemilik file. Jangan melakukan refactor besar di Hari 3 — hanya perbaikan bug dan stabilitas.

### Step 23 — Bekukan kode, deploy final, dan seed final

Lakukan berurutan (satu orang mengendalikan laptop, yang lain memeriksa):

1. Pastikan **semua PR sudah merged** ke `main`; tidak ada branch penting yang menggantung.
2. Di kedua laptop:
   ```powershell
   git checkout main
   git pull
   npm install
   npm run lint
   npm run typecheck
   npm run test
   npm run build
   ```
3. Jika ada migrasi baru yang belum diterapkan, `npm run db:push`. Lalu uji backend:
   ```powershell
   npm run seed
   npm run test:rls
   ```
   (`test:rls` mungkin menambah lalu membersihkan data uji; setelah ini kita akan seed ulang.)
4. **Seed final** — jalankan sekali lagi agar data demo bersih dan seragam:
   ```powershell
   npm run seed
   ```
   Setelah ini, **jangan** menjalankan skrip/uji yang mengubah data secara manual. Uji hanya alur baca atau, bila membuat data baru lewat UI, pastikan tampilannya wajar.
5. **Vercel Production:**
   - Buka dashboard Vercel → pastikan deployment terakhir dari branch `main` berstatus **Ready**. Jika belum, klik **Redeploy**.
   - Buka Project → Settings → Environment Variables → pastikan `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_DEMO_PASSWORD` sama dengan `.env.local`, dan `VITE_PUBLIC_BASE_URL` = domain produksi final (tanpa slash akhir). Setiap mengubah env, wajib **Redeploy**.
   - Buka domain produksi di Incognito → login cepat Warga → buat/lihat surat seed yang sudah terbit → buka halaman cetak → pindai QR atau salin URL verifikasinya → pastikan URL yang terbentuk memakai domain produksi, bukan `localhost`.
6. **Jaga Supabase tetap aktif:** buka dashboard Supabase (proyek gratis bisa di-pause karena tidak aktif; buka dashboard setiap hari menjelang & selama penilaian 26–27 Des). Jangan mengubah skema/kebijakan setelah pembekuan.
7. Tandai di chat: "Kode beku — mulai 25 Des hanya perbaikan bug kritis & dokumen."

### Step 24 — README final (dikerjakan Orang 2, direview Orang 1)

Buka `README.md` di repo (ikuti struktur template AXIS yang sudah ada) dan pastikan semua bagian terisi:

- [ ] Judul & ringkasan LADESA, kategori **B — Organizational Management & Governance**, identitas tim (nama anggota; **tanpa NIM/HP** sesuai template).
- [ ] Daftar fitur (4 modul, chain approval, SLA, QR/verifikasi, lacak kode resi, portal publik, dasbor).
- [ ] Teknologi yang dipakai (React, Vite, TypeScript, Tailwind, Supabase, Vercel).
- [ ] Alur utama (ringkas, bahasa mudah).
- [ ] Cara menjalankan lokal: prasyarat, `npm install`, salin `.env.example` → `.env.local`, isi env, `npx supabase link --project-ref ...`, `npm run db:push`, `npm run seed`, `npm run dev`, `npm run test:rls`.
- [ ] Pengujian: ringkasan matriks T-01…T-18 dan tautan `docs/testing/RLS-REPORT.md`.
- [ ] Tautan: live URL Vercel, repo GitHub, video demo (YouTube/Drive), dokumen PDF ringkasan.
- [ ] Akun demo: tabel email, peran, wilayah, dan **cara masuk cepat**; tulis "kata sandi dikirim melalui kanal resmi panitia", **jangan tulis password di README**.
- [ ] Tim & kontribusi; lisensi (MIT — konfirmasi ke anggota); atribusi library & aset.
- [ ] Catatan simulasi: semua nama/NIK/alamat/data adalah fiktif.

Commit & push perubahan README lewat PR (atau langsung di PR B7). Pastikan repo **Public** dan README tampil rapi di halaman depan GitHub.

### Step 25 — PDF ringkasan 3–5 halaman (berdua)

Gunakan Google Docs/Word/Canva; bagi tugas sesuai bagian. Kumpulkan tangkapan layar dari aplikasi produksi dengan data seed (desktop 1440px dan ponsel 360px via DevTools device toolbar).

Struktur yang disarankan (sesuai PRD Lampiran A.3):
1. **Halaman 1:** identitas tim & kategori, judul LADESA, ringkasan masalah & solusi, target pengguna (4 peran ringkas), tautan live/repo/video/PDF.
2. **Halaman 2:** alur pengguna (diagram sederhana Warga → Admin RT → Admin RW → Admin Pusat, plus revisi/tolak/batal) dan ringkasan 4 modul; rancangan layar & alasan desain; arsitektur singkat + teknologi.
3. **Halaman 3:** tangkapan layar desktop & seluler (beranda publik, login cepat, dasbor Warga, form surat, antrean admin, verifikasi QR, dasbor Pusat).
4. **Halaman 4:** hasil uji fungsional & RLS (ringkas, 4–6 poin + tabel kecil), fitur utama, diferensiasi/inovasi (SLA per tahap, audit trail, QR verifikasi, lacak kode resi, dasbor beban kerja), dampak & kelayakan untuk desa.
5. **Halaman 5 (bila perlu):** akun demo **tanpa kata sandi**, cara mencoba, atribusi/lisensi.

**Checklist PDF:**
- [ ] Jumlah halaman akhir **3–5 halaman** (hitung di penampil PDF, bukan perkiraan).
- [ ] Tidak ada kata sandi/kunci rahasia di dalamnya.
- [ ] Semua tautan bisa diklik dan benar.
- [ ] Teks terbaca jelas, screenshot tidak pecah, bahasa Indonesia baku.
- [ ] Beri nama file jelas, mis. `LADESA-Ringkasan-Tim.pdf`, simpan di lokasi yang bisa diakses publik (Google Drive “Anyone with the link” / unggah ke repo `docs/` bila diizinkan template) — cek di Incognito.

### Step 26 — Video demo ≤ 3 menit (berdua)

**Persiapan:** siapkan data seed segar, dua akun browser/Incognito agar perpindahan peran cepat (atau logout-masuk cepat), tutup notifikasi/chat pribadi, resolusi layar 1920×1080, volume rapi. Rekam **layar aplikasi live** (jangan slideshow). Tools gratis: OBS Studio, Xbox Game Bar (Win+G), atau rekam layar + edit di CapCut.

**Naskah & timing (target total 2:45–2:55):**

| Waktu | Isi |
| --- | --- |
| 0:00–0:20 | Masalah: warga harus berulang ke kantor desa, status pengajuan tidak jelas, data layanan tersebar |
| 0:20–0:40 | Solusi: LADESA — 4 layanan administrasi desa dalam satu alur berjenjang, transparan, bisa dipantau |
| 0:40–1:25 | Demo Surat: Warga (masuk cepat) ajukan SKD → Admin RT setujui → Admin RW setujui → Admin Pusat setujui → surat terbit bernomor + QR → cetak A4 → verifikasi QR di Incognito |
| 1:25–2:05 | Singgung cepat Pengaduan (foto & tanggapan wajib), Bansos (kuota & penyaluran), Aset (cek ketersediaan & pengembalian) — tunjukkan halaman/antrean nyata, pindah peran cepat |
| 2:05–2:30 | Inovasi: SLA per tahap, audit trail/linimasa, lacak kode resi publik, portal transparansi, dasbor beban kerja & tren Admin Pusat |
| 2:30–2:55 | Manfaat untuk desa, tautan demo/repo, penutup singkat |

**Checklist video:**
- [ ] Durasi **≤ 3:00 menit** (cek di pemutar).
- [ ] Menampilkan aplikasi live yang berfungsi (bukan gambar statis).
- [ ] Narasi/teks bahasa Indonesia jelas; tidak ada data pribadi nyata (semua data fiktif).
- [ ] Tidak memperlihatkan `.env.local`, dashboard Supabase, atau password.
- [ ] Upload ke YouTube (Unlisted/Public) atau Google Drive (akses publik) → **uji buka di Incognito** → salin tautan ke README & PDF.

### Step 27 — Kirim akun demo ke panitia (kanal resmi/privat)

Baca `docs/CHECKLIST-PENGUMPULAN.md` dan guidebook untuk memastikan kanal pengumpulan (form/WhatsApp narahubung). Siapkan pesan berisi:

- Judul: **LADESA — AXIS 2026 Kategori B — [Nama Tim]**
- Tautan live: `https://<domain-vercel>`
- Cara mencoba: halaman `/masuk` menyediakan tombol **Masuk cepat** (disarankan), atau login manual:

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Warga | `warga1@ladesa.demo` | *(satu kata sandi demo dari `.env.local`)* |
| Admin RT 001 | `admin.rt001@ladesa.demo` | sama |
| Admin RW 01 | `admin.rw01@ladesa.demo` | sama |
| Admin Pusat | `admin.pusat@ladesa.demo` | sama |
| Warga (isolasi) | `warga2@ladesa.demo` | sama |
| Admin RT 003 | `admin.rt003@ladesa.demo` | sama |
| Admin RW 02 | `admin.rw02@ladesa.demo` | sama |

- Catatan: semua data fiktif; tahapan uji cepat tersedia di README; video & PDF tertaut di README.
- **Kirim hanya lewat kanal resmi/privat**, jangan menaruh kata sandi di README, PDF publik, atau repo.

### Step 28 — Verifikasi akhir sebelum submit

Lakukan berdua di **jendela Incognito**:

- [ ] Tautan live Vercel terbuka di desktop & ponsel; tidak ada error konsol/halaman putih.
- [ ] Refresh di rute dalam (`/verifikasi/VRF-...`, `/lacak/LDS-...`, `/app`, `/pusat`, `/admin`) tidak 404.
- [ ] Login 4 akun via tombol masuk cepat berfungsi dengan `VITE_DEMO_PASSWORD` produksi; logout mengunci rute.
- [ ] Surat seed terbit bisa diverifikasi lewat QR/URL; nama disamarkan; tidak ada NIK/alamat.
- [ ] Lacak kode resi menampilkan status & linimasa tanpa data pribadi.
- [ ] Statistik publik & dasbor `/pusat` menampilkan angka (bukan kosong/error) setelah seed final.
- [ ] Tautan di README (live, repo, video, PDF) bisa dibuka Incognito; repo **Public**; README sesuai template; tidak ada kata sandi di repo/README.
- [ ] Video ≤ 3 menit & PDF 3–5 halaman dapat diakses publik.
- [ ] Kredensial demo sudah dikirim lewat kanal resmi/privat (simpan bukti kirim/tangkapan layar).
- [ ] `docs/CHECKLIST-PENGUMPULAN.md` sudah dicentang semua; formulir pengumpulan (bila ada) sudah terkirim sebelum **25 Des 2026 23.59 WIB**.
- [ ] Jangan push perubahan besar setelah pengumpulan; pantau dashboard Supabase/Vercel tetap aktif selama penilaian 26–27 Des.

---

## 6. Pembagian deliverable non-kode (saran)

| Deliverable | Orang 1 (Track A) | Orang 2 (Track B) |
| --- | --- | --- |
| PDF ringkasan | Bagian teknis: arsitektur, RLS, hasil uji, inovasi | Bagian produk/UI/UX, alur, screenshot, tata letak akhir |
| Video demo | Menyiapkan data & menjalankan alur surat/bansos/pusat saat rekaman | Menyusun skrip, merekam & mengedit, upload |
| README final | Review teknis, isi bagian pengujian & tautan laporan | Penulis utama & finalisasi tampilan |
| Kirim kredensial & submit | Menyiapkan data akun & memeriksa isi pesan | Mengirim via kanal resmi & menyimpan bukti |
| Seed final & deploy | Menjalankan seed final & `test:rls` | Memastikan Vercel production & env benar |

---

## 7. Cara memakai agent secara efektif (dan hemat token)

1. **Satu sesi baru per task.** Jangan melanjutkan sesi lama untuk task berbeda — konteks lama membuat agent lambat, mahal, dan mudah lupa aturan.
2. **Copy persis satu blok prompt** dari `prompts/track-a.md` atau `prompts/track-b.md`. Tidak perlu menempel PRD, kontrak, atau kode; agent sudah diarahkan membacanya sendiri.
3. **Jika ada informasi baru**, tambahkan maksimal 3 baris di bagian `Konteks tambahan` (misal: "RPC `statistik_dasbor` mengembalikan field `baz`", atau "bug dari reviewer: tombol X tidak muncul di 360px").
4. **Jika agent melenceng / reviewer minta perbaikan di sesi yang sama**, gunakan blok **Prompt Re-anchor** di bagian bawah file prompt, isi 1–3 poin umpan balik + nama branch. Jangan menjelaskan ulang semuanya.
5. **Jika sesi sudah kacau/berulang error**, hentikan dan buka sesi baru dengan blok **Prompt Perbaikan Cepat** + 5–10 baris error terakhir.
6. **Jangan menyuruh agent mengerjakan task milik track lain** atau mengedit file track lain. Jika dependency belum ada, agent diminta mencatat blocker di status dan mengerjakan bagian lain.
7. **Saat agent selesai**, minta laporan ringkas saja: file yang diubah, hasil `lint/typecheck/build/test` (dan `test:rls` untuk Track A), sisa masalah. Jangan minta dump seluruh kode.
8. **Review manusia tetap wajib**, terutama untuk migrasi SQL/RLS, `package.json`, `src/app/**`, dan `docs/CONTRACT.md`.
9. **Jangan pernah menaruh kredensial di prompt agent** (kecuali agent membaca `.env.local` lewat skrip yang memang membutuhkannya; jangan tempel isinya ke chat).

---

## 8. Masalah umum & solusi

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| `npm.ps1 cannot be loaded...` | Execution policy PowerShell | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, buka ulang terminal |
| `npm install` gagal | Node terlalu lama / jaringan | Pastikan Node 20/22 LTS; hapus `node_modules` & `package-lock.json` hanya bila disarankan; coba ulang |
| CI merah di PR | lint/typecheck/test/build gagal | Buka tab Checks → salin 5–10 baris error → sesi agent yang sama dengan Prompt Re-anchor |
| `git push` ditolak (non-fast-forward / behind) | `main` sudah maju | Di branch task: `git fetch origin && git rebase origin/main`; selesaikan konflik di file sendiri; push ulang |
| Konflik di file track lain | Dua track mengedit file sama | Jangan paksa; batalkan rebase (`git rebase --abort`), kabari pasangan, minta pemilik file menyesuaikan |
| `npx supabase link` gagal | Belum login / password DB salah | `npx supabase login` ulang; reset DB password di Project Settings → Database bila lupa |
| `npm run db:push` gagal | CLI/jaringan/masalah riwayat migrasi | Alternatif: buka Supabase SQL Editor, jalankan isi file `supabase/migrations/*.sql` **urut nama file** satu per satu. Jika memilih cara manual ini, lakukan untuk semua migrasi berikutnya (jangan campur dengan `db:push`) |
| `npm run seed` error `Invalid API key` / `AUTH_WAJIB` | `.env.local` salah/tertukar (anon vs service role) atau ada spasi/baris | Perbaiki `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DEMO_PASSWORD`; pastikan file tersimpan; jalankan ulang |
| Tombol masuk cepat gagal | `VITE_DEMO_PASSWORD` ≠ password saat seed; env Vercel belum di-redeploy | Samakan `DEMO_PASSWORD` & `VITE_DEMO_PASSWORD`, jalankan `npm run seed`; di Vercel perbarui env lalu Redeploy |
| Login berhasil tapi data kosong/“akses ditolak” | Belum seed / login peran tidak sesuai wilayah | `npm run seed`; cek akun yang dipakai (mis. RT 001 hanya melihat RT 001) |
| Halaman putih setelah build/deploy | Env Vercel belum diisi / build error | Cek `VITE_*` di Vercel, lihat tab Deployments → build logs, Redeploy |
| Refresh di rute dalam 404 di Vercel | Rewrite SPA belum ada | Pastikan `vercel.json` sudah ter-merge; Redeploy |
| QR di produksi mengarah ke `localhost` | `VITE_PUBLIC_BASE_URL` belum diubah/di-redeploy | Isi env Vercel dengan domain produksi (tanpa slash akhir), Redeploy, lalu buat/lihat ulang halaman cetak |
| Upload foto pengaduan gagal | File >2 MB/bukan JPG-PNG-WebP; bucket belum dibuat | Kompres/ganti file; pastikan migrasi A1 (bucket `pengaduan-foto`) sudah diterapkan |
| `npm run test:rls` ada FAIL | Perubahan SQL/seed belum diterapkan; data uji tersisa; env tidak sinkron | Jalankan `npm run db:push` lalu `npm run seed` ulang; baca detail FAIL dan teruskan ke Track A |
| Supabase tidak bisa diakses saat demo | Proyek gratis ter-pause karena tidak aktif | Buka dashboard Supabase → Restore/Pause toggle; lakukan setiap hari menjelang penilaian |
| Agent macet/error berulang | Sesi terlalu panjang/konteks kacau | Hentikan, mulai sesi baru dengan Prompt Perbaikan Cepat + error terakhir |
| `.env.local` tidak sengaja ter-commit | `.gitignore` belum ada saat commit | Hapus dari repo, segera rotasi service role key & password di Supabase/Vercel, perbarui `.env.local` berdua |
| Waktu mepet | Ada task meleset | Ikuti cut list `docs/plans/dev-split.md` §7: potong P2, lalu opsional yang disepakati; **jangan potong** RLS, 4 modul, chain approval, nomor surat/QR, kuota/stok, portal publik, dasbor, seed, login cepat |

---

## 9. Lampiran

### 9.1 Peta prompt

| Track A (`prompts/track-a.md`) | Track B (`prompts/track-b.md`) |
| --- | --- |
| A1 Fondasi DB, seed, uji RLS dasar | B1 Scaffold & toolchain |
| A2 Semua RPC + statistik + uji RLS lengkap | B2 UI, workflow, lib, `useAuth` |
| A3 Surat + verifikasi publik | B3 Auth, router, shell, login |
| A4 Bansos | B4 Pengaduan + dasbor Warga |
| A5 Dasbor Admin Pusat | B5 Aset |
| A6 QA backend/RLS | B6 Portal publik + antrean admin |
| Prompt re-anchor & perbaikan cepat | B7 QA frontend, README, rilis + re-anchor |

### 9.2 Perintah Git sering dipakai

```powershell
# Ambil perubahan terbaru
git checkout main
git pull

# Mulai task baru
git checkout -b a/03-surat-verifikasi

# Cek file yang berubah di branch (sebelum PR)
git diff --stat main...HEAD

# Sinkron dengan main sebelum PR
git fetch origin
git rebase origin/main

# Push branch & buat PR (jika pakai GitHub CLI)
git push -u origin a/03-surat-verifikasi
gh pr create --fill

# Kembali ke main & hapus branch lokal setelah PR di-merge
git checkout main
git pull
git branch -d a/03-surat-verifikasi
```

### 9.3 Akun demo (semua data fiktif)

Kata sandi semua akun = nilai `DEMO_PASSWORD` di `.env.local` (jangan ditulis di README/PDF publik).

| Peran | Nama | Email | Wilayah | Masuk cepat |
| --- | --- | --- | --- | --- |
| Warga | Budi Santoso | `warga1@ladesa.demo` | RT 001 / RW 01 | Ya |
| Warga | Siti Aminah | `warga2@ladesa.demo` | RT 003 / RW 02 | Tidak |
| Admin RT | Andi Pratama | `admin.rt001@ladesa.demo` | RT 001 | Ya |
| Admin RT | Dewi Lestari | `admin.rt003@ladesa.demo` | RT 003 | Tidak |
| Admin RW | Rina Wulandari | `admin.rw01@ladesa.demo` | RW 01 | Ya |
| Admin RW | Agus Salim | `admin.rw02@ladesa.demo` | RW 02 | Tidak |
| Admin Pusat | Suryadi | `admin.pusat@ladesa.demo` | Desa | Ya |

### 9.4 Alur uji cepat setelah seed (untuk demo juri / cek harian)

1. Buka beranda publik `/` dan `/layanan` di Incognito → lihat statistik, program bansos, katalog aset.
2. `/masuk` → **Masuk cepat Warga** → `/app/surat/baru` → buat SKD → catat kode resi → logout.
3. **Masuk cepat Admin RT 001** → `/admin/antrean` → buka surat → **Setujui** → logout.
4. **Masuk cepat Admin RW 01** → setujui → logout.
5. **Masuk cepat Admin Pusat** → `/pusat/antrean` → setujui → buka `/admin/surat/:id` atau `/pusat/surat` → lihat nomor & kode verifikasi → logout.
6. **Masuk cepat Warga** → `/app/surat` → detail → **Cetak** → cetak A4 / simpan PDF → pindai QR atau buka `/verifikasi/VRF-...` di Incognito.
7. Buka `/lacak`, masukkan kode resi tadi → lihat linimasa tanpa data pribadi.
8. **Masuk cepat Admin Pusat** → `/pusat` → tunjukkan KPI, grafik, beban kerja, terlambat aktif, aktivitas terbaru.
9. Opsional: tunjukkan pengaduan dengan foto, pendaftaran bansos, dan peminjaman aset dari data seed atau alur baru.

### 9.5 Tautan & referensi penting

- Guidebook AXIS 2026: https://axis-competition.github.io/axis-2026/guidebook.html
- Template submission: https://github.com/axis-competition/submission-template
- Repo: https://github.com/mtaqinnaufal/desa-administrative
- PRD: `docs/plans/2026-12-22-ladesa-prd.md`
- Kontrak: `docs/CONTRACT.md`
- Pembagian track & cut list: `docs/plans/dev-split.md`
- Checklist pengumpulan template: `docs/CHECKLIST-PENGUMPULAN.md`
- Aturan agent: `AGENTS.md`

---

*Selamat mengerjakan! Jika ada yang tidak jelas di tengah jalan, tanyakan ke pasangan Anda dulu, cek `docs/status/track-*.md`, lalu baca bagian terkait di panduan ini. Prioritas utama: semua fitur inti berfungsi di URL live, data seed rapi, akun demo bisa dipakai juri, dan pengumpulan terkirim sebelum 25 Desember 2026 pukul 23.59 WIB.*


