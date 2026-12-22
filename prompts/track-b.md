# Prompt Track B — Platform UI, Pengaduan, Aset, Portal Publik, Antrean Admin

Cara pakai: buka **sesi agent baru** di root repo `desa-administrative`, lalu copy **satu blok berpagar** sesuai task. Ganti bagian `Konteks tambahan` hanya bila ada info baru (maks 3 baris). Jangan menempel PRD.

---

## Prompt B1 — Scaffold & Toolchain (PRIORITAS: merge cepat agar Track A bisa seed)

```text
Kamu adalah agent implementasi Track B proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-b.md, docs/status/track-a.md.

Konteks tambahan: (isi hanya bila ada)

TASK B1 — Scaffold proyek, toolchain, tipe domain, env, CI, deploy config.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b b/01-scaffold`.

Baca PRD hanya bagian: §4.1, §4.2, §2.13 (NFR), §1.4 (batasan guidebook). Jangan baca seluruh PRD. Baca CONTRACT §1, §2, §3, §5, §9.

Lingkup (file milik Track B):
1. `package.json` + lockfile: React 18/19 + Vite + TypeScript strict; dependency & script minimum sesuai CONTRACT §9 (termasuk `react-router-dom`, `@supabase/supabase-js`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `lucide-react`, `recharts`, `qrcode` + `@types/qrcode`, `sonner`, `clsx`, `tailwind-merge`, `@fontsource-variable/plus-jakarta-sans`, primitif UI aksesibel pilihanmu; dev: tailwindcss, eslint, prettier, vitest, @testing-library/react, jsdom, tsx, dotenv, supabase, types). Script persis: `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run --passWithNoTests`), `format`, `seed` (`tsx scripts/seed.ts`), `test:rls` (`tsx scripts/test-rls.ts`), `db:push` (`supabase db push`), `db:types` (`supabase gen types typescript --linked > src/types/database.types.ts`). Pastikan `npm install` sukses di Windows.
2. Konfigurasi: `vite.config.ts` (alias `@` → `src`, plugin React + Tailwind), `tsconfig.json`/`tsconfig.app.json`/`tsconfig.node.json` (strict, paths `@/*`), `index.html` (`lang="id"`, title LADESA, viewport), ESLint + Prettier, `src/main.tsx`, `src/App.tsx` minimal sementara (nanti diganti B3), `src/index.css` berisi token desain Tailwind: palet hijau-mint primer + amber aksen di atas latar terang, font Plus Jakarta Sans (import `@fontsource-variable/plus-jakarta-sans`), style fokus terlihat global (`:focus-visible`), dasar `body`. Pastikan kontras teks AA.
3. `src/types/domain.ts`: SEMUA tipe persis CONTRACT §5 (jangan ubah nama/field).
4. `src/lib/env.ts` + `src/lib/supabase.ts`: baca `import.meta.env.VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_DEMO_PASSWORD`, `VITE_PUBLIC_BASE_URL`; export `env` dan `isEnvConfigured`; `supabase = createClient(...)` dengan fallback placeholder agar build/CI tanpa env tidak crash (App menampilkan pesan konfigurasi bila `!isEnvConfigured`).
5. `.env.example` (semua variabel CONTRACT §2 dengan komentar; nilai kosong), `.gitignore` (node_modules, dist, .env, .env.local, .env.*.local, kecuali .env.example), `vercel.json` (rewrite SPA semua rute ke `/index.html`), `public/` bila perlu.
6. `.github/workflows/ci.yml`: Node 20, `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` (isi env dummy `VITE_SUPABASE_URL=https://example.supabase.co`, `VITE_SUPABASE_ANON_KEY=dummy`, `VITE_DEMO_PASSWORD=dummy`, `VITE_PUBLIC_BASE_URL=http://localhost:5173`). `.github/pull_request_template.md`: ringkasan, file utama, hasil cek, catatan kontrak, screenshot.
7. Jangan mengubah `README.md` template AXIS secara struktural (finalisasi di B7). Jangan membuat `scripts/seed.ts`/`test-rls.ts` (itu milik Track A).

PENTING: PR B1 adalah unblocker Track A (butuh script & dependency). Selesaikan secepatnya, jalankan `npm install`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, update `docs/status/track-b.md`, commit, push, buka PR dengan judul `[B1] scaffold & toolchain` dan beri tanda "unblocker Track A" di body PR/status.
```

---

## Prompt B2 — Design System, Komponen Workflow, Lib Bersama

```text
Kamu adalah agent implementasi Track B proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-b.md, docs/status/track-a.md.

Konteks tambahan: (isi hanya bila ada)

TASK B2 — Komponen UI, komponen workflow (termasuk ApprovalPanel, Timeline, StatusBadge, SlaBadge), dan lib bersama.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b b/02-ui-shared`.

Baca PRD hanya bagian: §2.4, §2.10, §2.13, §2.12 (US-03, US-04, US-21, US-22), §4.10. Baca CONTRACT §5, §7 (bentuk RPC & error), §8 lengkap.

Lingkup (file milik Track B):
1. `src/components/ui/` + barrel `index.ts`: `Button`, `Field`, `Input`, `Textarea`, `Select` (native select distyling, props `options`), `Checkbox`, `Card`, `Badge`, `Alert`, `Skeleton`, `Dialog`, `ConfirmDialog` persis CONTRACT §8.3. Pakai token desain B1; aksesibel (label, `aria-invalid`, `aria-describedby`, Dialog: role dialog, fokus awal, focus trap, Esc menutup, kembalikan fokus; tombol `type="button"` default kecuali submit). Jangan memakai `alert()/confirm()`.
2. `src/lib/auth.tsx`: `AuthProvider` + `useAuth()` persis CONTRACT §8.1 (login email+password via `supabase.auth.signInWithPassword`, ambil profil dari `profiles` dengan embed `rt(kode,nama), rw(kode,nama)`, `onAuthStateChange`, `signOut` + `queryClient.clear()`, loading sesi awal, tangani profil tidak ada). File ini adalah bagian dari lib bersama; B3 akan memakainya di guard/shell/login.
3. `src/components/workflow/` + barrel `index.ts` persis CONTRACT §8.4: `StatusBadge`, `SlaBadge`, `Timeline`, `ApprovalPanel`, `PageHeader`, `EmptyState`, `ErrorState`, `StatCard`. Perhatikan detail:
   - `StatusBadge`: ikon + teks, tidak hanya warna; dukung `jenis` untuk label "Surat Terbit".
   - `SlaBadge`: memakai `slaIndicator`; tampil ikon+teks ("Tepat waktu"/"Mendekati tenggat"/"Terlambat"), update berkala (timer ringan 60 detik) agar indikator hidup; null bila status tidak aktif.
   - `Timeline`: kronologis sesuai array, label aksi via `AKSI_LABEL`, waktu WIB, menampilkan aktor/tahap/catatan sesuai flag; item `sla` opsional ditampilkan sebagai badge kecil.
   - `ApprovalPanel`: props `{jenis, id, status, onSuccess?, className?}`; memakai `useAuth()` dari `src/lib/auth.tsx`; tombol hanya muncul bila `aksiAdminUntuk(role, status)` tidak kosong; dialog catatan (pengaduan: setujui wajib catatan ≥10; revisi/tolak wajib 10–500 untuk semua modul); konfirmasi untuk setujui final (pusat) & tolak; panggil RPC dengan peta `{surat:'aksi_surat', pengaduan:'aksi_pengaduan', bansos:'aksi_bansos', aset:'aksi_peminjaman'}` — PENTING: `aset` memakai `aksi_peminjaman` — parameter `{ p_id: id, p_aksi, p_catatan: catatan.trim() || null }`; sukses → `toast.success`, `queryClient.invalidateQueries()`, `onSuccess?.()`; gagal → tampilkan `extractErrorMessage(error)` (inline + toast).
   - Komponen chart wrapper (recharts) boleh ditambahkan kemudian.
4. `src/lib/format.ts`, `src/lib/status.ts`, `src/lib/sla.ts`, `src/lib/errors.ts`, `src/lib/query.ts` persis CONTRACT §8.1. `extractErrorMessage` wajib mem-parse `KODE|Pesan` (ambil pesan setelah `|`), error login salah, dan error jaringan.
5. Unit test Vitest untuk fungsi murni: batas SLA 75%/100%, jeda saat revisi (status non-aktif), label status, `bisaBatalWarga`, `aksiAdminUntuk`, `extractErrorMessage`, `formatJam`/`formatPersen` (null → "—"), `maskNama`, `todayWIB`. `npm run test` harus lulus.
6. Jangan mengedit `package.json` di luar menambah dependency test bila kurang (lebih baik sudah lengkap dari B1). Jangan mengerjakan halaman/rute (B3+).

Definisi selesai: semua export CONTRACT §8.1 (termasuk `useAuth`)/8.3/8.4 ada dan ter-type; `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` lulus. Update `docs/status/track-b.md` (sebutkan komponen & `useAuth` siap dipakai Track A), commit, push, buka PR. Bila ada perubahan kecil pada kontrak export, tulis di status + PR.
```

---

## Prompt B3 — Auth, Router, Shell, Login, Halaman Placeholder

```text
Kamu adalah agent implementasi Track B proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-b.md, docs/status/track-a.md (pastikan B1 & B2 sudah merged di main; jika B2 belum, selesaikan yang bisa dulu).

Konteks tambahan: (isi hanya bila ada)

TASK B3 — Autentikasi, router otomatis, guard, RoleShell/PublicLayout, halaman login + masuk cepat, placeholder `/app` & `/admin`.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b b/03-auth-shell-router`.

Baca PRD hanya bagian: §2.2, §2.3, §2.4, §2.13, §2.12 (US-01, US-02, US-21, US-22), §4.2, §4.4, §4.10. Baca CONTRACT §2, §3, §4, §8.1, §8.2, §8.4.

Lingkup (file milik Track B):
1. `src/app/guards.tsx`: `withShell(allow, element)` (RequireAuth + RoleShell), `withPublic(element)` (PublicLayout), `RequireAuth` (loading screen; tanpa sesi → `/masuk` simpan `state.from`; peran tidak diizinkan → redirect `homePathUntukRole(profil.role)`; `isEnvConfigured` false → tampilan error konfigurasi yang jelas). Gunakan `useAuth()` yang sudah dibuat di B2 (`src/lib/auth.tsx`); jangan ubah API-nya.
2. `src/app/router.tsx`: `createBrowserRouter` yang otomatis menggabungkan semua `src/features/*/routes.tsx` via `import.meta.glob('/src/features/*/routes.tsx', { eager: true })` (masing-masing export `routes: RouteObject[]`), + catch-all 404 (`src/app/NotFoundPage.tsx`) dengan tautan beranda publik/peran. `src/App.tsx`: `QueryClientProvider`, `AuthProvider`, `RouterProvider`, `<Toaster richColors position="top-center" />`. Pastikan urutan provider benar (AuthProvider membutuhkan QueryClient karena signOut memanggil queryClient).
3. `src/app/navigation.ts`: `NAV_BY_ROLE: Record<UserRole, { to: string; label: string; icon?: LucideIcon; end?: boolean }[]>` lengkap sesuai CONTRACT §4: warga (`/app` Dasbor, `/app/surat` Surat, `/app/pengaduan` Pengaduan, `/app/bansos` Bansos, `/app/aset` Aset), admin_rt/admin_rw (`/admin` Dasbor, `/admin/antrean` Antrean), admin_pusat (`/pusat` Dasbor, `/pusat/antrean` Antrean, `/pusat/surat` Surat, `/pusat/pengaduan` Pengaduan, `/pusat/bansos` Bansos, `/pusat/aset` Aset). Jangan memasukkan rute P2 kecuali sudah diimplementasikan.
4. `src/layouts/RoleShell.tsx` & `src/layouts/PublicLayout.tsx`: RoleShell dengan skip link ke `#konten`, sidebar desktop + drawer/bottom nav mobile (aksesibel: tombol menu, fokus, Esc), header menampilkan nama + peran + wilayah aktif, menu aktif dengan `aria-current`, tombol keluar (konfirmasi/logout → `/masuk`), `<main id="konten">`. PublicLayout: header brand LADESA, tautan `/`, `/layanan`, `/bansos`, `/aset`, `/verifikasi`, `/lacak`, tombol Masuk (atau Dasbor bila sudah login), menu mobile, footer desa + disclaimer "Data simulasi — Desa Sumbermakmur (fiktif)".
5. `src/features/auth/**` + `routes.tsx`: `/masuk` — form email+password (validasi, pesan error via `extractErrorMessage`, tampilkan loading), tombol "Masuk cepat" untuk 4 akun CONTRACT §3 (Warga `warga1@ladesa.demo`, Admin RT `admin.rt001@ladesa.demo`, Admin RW `admin.rw01@ladesa.demo`, Admin Pusat `admin.pusat@ladesa.demo`) memakai `VITE_DEMO_PASSWORD`; daftar 3 akun lainnya (Siti, Dewi, Agus) sebagai tombol/akun demo sekunder. Jika sudah login → redirect ke home peran. Tampilkan catatan bahwa semua data fiktif & kredensial demo dikirim resmi (jangan tulis password di UI selain yang memang tombol cepat butuhkan).
6. Placeholder sementara (akan dilanjutkan B4/B6): `src/features/dasbor-warga/routes.tsx` untuk `/app` (sapaan + ringkasan singkat "segera hadir" atau jumlah data dasar) dan `src/features/antrean-admin/routes.tsx` untuk `/admin` (placeholder dasbor wilayah). Halaman ini memakai `withShell`, jadi sudah menguji guard & shell. Jangan membuat rute `/pusat` (milik Track A5) dan jangan membuat rute fitur lain yang menjadi milik task berikutnya.
7. Aksesibilitas & responsif: uji login keyboard-only, fokus terlihat, tidak ada horizontal scroll di 360px.

Definisi selesai: login/logout 4 akun demo berfungsi (form & tombol cepat), redirect sesuai peran, guard mengunci rute, `/masuk` + `/app` + `/admin` tampil rapi di 360 & 1440, halaman `/pusat` sementara 404 (dokumentasikan di status). `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` lulus. Update `docs/status/track-b.md` (beri tahu Track A bahwa `withShell`, `withPublic`, `ApprovalPanel`, dll siap), commit, push, buka PR + screenshot. Jangan lanjut ke fitur Pengaduan/Aset/publik (B4–B6).
```

---

## Prompt B4 — Modul Pengaduan + Finalisasi Dasbor Warga

```text
Kamu adalah agent implementasi Track B proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-b.md, docs/status/track-a.md (pastikan A1 & A2 sudah merged; jika belum, kerjakan dulu bagian form/UI dan catat dependency).

Konteks tambahan: (isi hanya bila ada)

TASK B4 — Modul Pengaduan end-to-end + Dasbor Warga (`/app`).
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b b/04-pengaduan`.

Baca PRD hanya bagian: §2.4, §2.6, §2.9, §2.10, §2.12 (US-03, US-04, US-09, US-10, US-21, US-22), §4.8 (Storage), §4.9, §4.11 (T-09, T-14, T-15). Baca CONTRACT §4, §5, §6 (Storage), §7.1–7.2, §8.

Lingkup (file milik Track B):
1. `src/features/pengaduan/**` + `routes.tsx`:
   - Warga `/app/pengaduan` (daftar milik sendiri + status + SlaBadge + kode resi), `/app/pengaduan/baru` (kategori dari enum, judul 5–100, deskripsi 20–2000, patokan lokasi opsional <=200, foto opsional JPG/PNG/WebP <=2MB dengan pratinjau + validasi tipe/ukuran sebelum upload; alur: upload ke bucket `pengaduan-foto` path `{uid}/{uuid}.{ext}` → `ajukan_pengaduan`; jika upload/RPC gagal tampilkan error dan jangan tinggalkan data setengah jadi — best effort hapus objek; cek RLS storage), `/app/pengaduan/:id` (detail: status, kode resi, SlaBadge, isi, foto via `createSignedUrl(path, 300)` bila ada, Timeline audit_log termasuk tanggapan tiap tahap, form Kirim Revisi bila `revisi` via `kirim_revisi('pengaduan', id, data)` dengan opsi ganti/hapus foto, tombol Batalkan via `batalkan_pengajuan('pengaduan', id)` + ConfirmDialog).
   - Admin `/admin/pengaduan/:id` (data pemohon, isi, foto via signed URL, Timeline, SlaBadge, `ApprovalPanel jenis="pengaduan"` — tanggapan wajib tiap tahap sudah diwajibkan komponen/RPC; tampilkan petunjuk "Tanggapan wajib untuk semua aksi").
   - Pusat `/pusat/pengaduan` (daftar semua pengaduan + filter status/kategori + pencarian judul/kode resi; tautan ke `/admin/pengaduan/:id`).
   - Semua halaman: loading/empty/error + coba lagi, responsif 360–1440, aksesibel; semua tulis lewat RPC (kecuali upload/hapus Storage).
2. `src/features/dasbor-warga/**` (ganti placeholder `/app` dari B3): sapaan nama + wilayah, kartu ringkasan per modul (jumlah total/menunggu/revisi/selesai — hitung dari SELECT tabel milik sendiri via RLS atau query ringan; React Query), daftar "Perlu Revisi" lintas modul dengan tautan ke detail masing-masing (`/app/surat/:id`, `/app/pengaduan/:id`, `/app/bansos/pengajuan/:id`, `/app/aset/:id`), pintasan buat pengajuan baru (Surat, Pengaduan, Bansos, Aset), keadaan kosong untuk pengguna baru. Jangan memanggil RPC khusus yang tidak ada di kontrak; cukup SELECT tabel yang diizinkan RLS (`surat_pengajuan`, `pengaduan`, `bansos_pendaftaran`, `peminjaman_aset` — kolom `warga_id = auth.uid()` otomatis dibatasi RLS).
3. Jangan mengedit file Track A. Jika ada bug di file A, catat di status + pesan; jangan memperbaiki langsung.

Definisi selesai: alur pengaduan lengkap (tanpa foto & dengan foto, revisi/batal, tanggapan RT→RW→Pusat sampai `selesai`; aksi tanpa tanggapan ditolak) berjalan; foto tidak bisa diakses anon (uji signed URL tanpa sesi gagal); dasbor Warga final; `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` lulus. Update status, commit, push, buka PR + screenshot desktop/mobile. Jangan lanjut ke Aset (B5).
```

---

## Prompt B5 — Modul Peminjaman Aset

```text
Kamu adalah agent implementasi Track B proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-b.md, docs/status/track-a.md.

Konteks tambahan: (isi hanya bila ada)

TASK B5 — Modul Peminjaman Aset end-to-end.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b b/05-aset`.

Baca PRD hanya bagian: §2.4, §2.8, §2.9, §2.10, §2.12 (US-03, US-04, US-14, US-15, US-16, US-21, US-22), §4.11 (T-11, T-14, T-15). Baca CONTRACT §4, §5, §6, §7, §8.

Lingkup (hanya `src/features/aset/**`):
1. `routes.tsx` + halaman:
   - Warga `/app/aset` (katalog aset: SELECT `aset` yang `aktif=true`; tampil nama, kategori, deskripsi, stok_total, kondisi; tombol pinjam hanya bila stok > 0), `/app/aset/baru` (pilih aset aktif stok > 0, jumlah 1..stok_total, tanggal mulai & selesai >= hari ini WIB, selesai >= mulai, keperluan 10–500; setelah aset+tanggal dipilih panggil RPC `ketersediaan_aset(p_aset_id, p_tanggal_mulai, p_tanggal_selesai)` → tampilkan **ketersediaan real-time** `{stok_total, terpakai, tersedia, aktif}`; blokir kirim bila jumlah > tersedia atau aset nonaktif; kirim via `ajukan_peminjaman(p_aset_id, {jumlah, tanggal_mulai, tanggal_selesai, keperluan})`), `/app/aset/:id` (detail peminjaman: status, kode resi, SlaBadge, Timeline, data aset & tanggal, form Kirim Revisi via `kirim_revisi('aset', ...)`, Batalkan via `batalkan_pengajuan('aset', ...)`, info tanggal ambil/kembali & catatan kondisi bila ada).
   - Admin `/admin/aset/:id` (detail + data pemohon + aset + Timeline + SlaBadge + `ApprovalPanel jenis="aset"`; khusus Admin Pusat: saat `disetujui` tombol "Tandai Dipinjam" → `tandai_dipinjam`; saat `dipinjam` panel "Tandai Dikembalikan" dengan catatan kondisi wajib 5–500 → `tandai_dikembalikan`; badge "Terlambat dikembalikan" bila status `dipinjam` dan hari ini WIB > `tanggal_selesai`; tampilkan info aset nonaktif/stok).
   - Pusat `/pusat/aset` (kelola katalog: daftar semua aset termasuk nonaktif, buat/ubah/nonaktif/aktifkan via `kelola_aset`; daftar semua peminjaman dengan filter status + pencarian, badge terlambat, tautan ke `/admin/aset/:id`, aksi cepat tandai dipinjam/kembali boleh dari halaman ini atau detail).
   - Semua halaman: loading/empty/error + coba lagi, responsif, aksesibel. Tulis hanya via RPC.
2. Catatan ketersediaan: gunakan RPC `ketersediaan_aset` (CONTRACT §7.3, dibuat Track A di A2). Jangan menghitung ketersediaan dari SELECT peminjaman orang lain (RLS warga hanya mengizinkan baris miliknya). Bila RPC belum ada di DB, catat blocker di status dan tetap tampilkan error `STOK_TIDAK_CUKUP` dari RPC `ajukan_peminjaman` dengan jelas.

Definisi selesai: alur aset lengkap (katalog, pengajuan, validasi stok/tanggal, revisi/tolak/batal, approval RT→RW→Pusat dengan cek ulang stok, dipinjam → dikembalikan dengan catatan wajib, indikator terlambat) berjalan; `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` lulus. Update status, commit, push, buka PR + screenshot. Jangan lanjut ke portal publik (B6).
```

---

## Prompt B6 — Portal Publik + Dasbor/Antrean Admin RT–RW & Pusat

```text
Kamu adalah agent implementasi Track B proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-b.md, docs/status/track-a.md (pastikan A2 sudah merged; untuk angka dasbor Pusat butuh A5).

Konteks tambahan: (isi hanya bila ada)

TASK B6 — Portal publik (`/`, `/layanan`, `/bansos`, `/aset`, `/lacak`, `/lacak/:kode`) + dasbor/antrean admin (`/admin`, `/admin/antrean`, `/pusat/antrean`).
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b b/06-publik-antrean`.

Baca PRD hanya bagian: §2.3, §2.4, §2.9, §2.10, §2.11 (UC terkait), §2.12 (US-17, US-18, US-19, US-21, US-22), §4.7, §4.10, §4.11 (T-07, T-13, T-14, T-15). Baca CONTRACT §4, §5, §6, §7.3, §8.

Lingkup (file milik Track B):
1. `src/features/publik/**` + `routes.tsx` (semua memakai `withPublic`):
   - `/` beranda: identitas Desa Sumbermakmur, ringkasan 4 layanan, statistik agregat dari `statistik_publik()` (kartu total, final sukses per modul, rata-rata waktu proses, tingkat persetujuan, pengaduan per kategori; null → "—"), program bansos dari `program_bansos_publik()` (status buka/tutup, periode, kuota terisi/total, tautan `/bansos`), katalog aset dari `aset_publik()` (tautan `/aset`), CTA ajukan layanan (`/masuk`), tautan verifikasi & lacak.
   - `/layanan`: data dari `layanan_publik()` + penjelasan 4 layanan, 6 jenis surat + persyaratan, alur persetujuan, SLA 24/24/48 jam.
   - `/bansos`: daftar program dari `program_bansos_publik()` (kategori, deskripsi, syarat, periode, kuota terisi/total, status), CTA masuk untuk mendaftar.
   - `/aset`: katalog dari `aset_publik()` (nama, kategori, deskripsi, stok, kondisi), tanpa data peminjam.
   - `/lacak` & `/lacak/:kode`: input kode resi (format `LDS-{SRT|ADU|BNS|ASET}-{YYMM}-{6}`), panggil `lacak_pengajuan`; tampil jenis layanan, kode, status, Timeline (`showActor={false} showNotes={false}`) dari `linimasa`; kode tidak ditemukan → pesan netral; tangani loading/error jaringan.
2. `src/features/antrean-admin/**` (ganti placeholder `/admin` dari B3), `routes.tsx`:
   - `/admin` (admin_rt, admin_rw): dasbor wilayah dengan `statistik_wilayah()` + `withShell`: kartu Menunggu Tindakan Saya (rincian per modul), Mendekati Tenggat, Terlambat, Selesai 30 hari, ringkasan per modul, tautan ke `/admin/antrean`.
   - `/admin/antrean`: antrean gabungan 4 modul (SELECT 4 tabel sesuai RLS wilayah, embed pemohon; hanya status aktif relevan atau semua status dengan filter?), filter modul (`surat`/`pengaduan`/`bansos`/`aset`), filter status, pencarian nama/kode resi, urut tenggat terdekat (`stage_entered_at` terlama dulu), tiap kartu/baris berisi modul, pemohon, kode resi, status, SlaBadge, tautan ke `/admin/{modul}/:id`; tampilan kartu di ponsel (tanpa horizontal scroll), tabel/list di desktop. Jangan menampilkan item yang bukan tahap peran saat ini sebagai "antrean saya"? — tampilkan yang sedang menunggu tahap peran (RT: `menunggu_rt`; RW: `menunggu_rw`), plus tab "Semua di wilayah" bila mudah.
   - `/pusat/antrean` (admin_pusat): antrean tahap Pusat semua modul + filter modul/status + pencarian + SlaBadge + tautan `/admin/{modul}/:id`; data via SELECT (RLS pusat semua).
   - Opsional P2 hanya jika waktu cukup: `/admin/riwayat` & `/pusat/riwayat` (audit_log terbaru, filter modul, tanpa data sensitif berlebih).
   - Semua halaman: loading/empty/error + coba lagi, responsif 360–1440, keyboard accessible.
3. Jangan mengedit file Track A. Jika API/field yang dijanjikan kontrak tidak cocok, catat di status + pesan Track A.

Definisi selesai: semua rute publik dan antrean tampil dengan data seed, statistik cocok dengan `statistik_publik()`/`statistik_wilayah()`, lacak kode tiap modul & kode acak berfungsi, deep link langsung (`/lacak/LDS-...`) bekerja saat refresh, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` lulus. Update status, commit, push, buka PR + screenshot desktop/mobile.
```

---

## Prompt B7 — QA Frontend, Aksesibilitas, Responsif, README & Rilis

```text
Kamu adalah agent implementasi Track B proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-b.md, docs/status/track-a.md.

Konteks tambahan: (isi hanya bila ada; sebutkan temuan/bug prioritas)

TASK B7 — QA frontend, aksesibilitas, responsif, README final, verifikasi rilis.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b b/07-qa-rilis`.

Baca PRD hanya bagian: §2.12 (US-21, US-22), §2.13, §4.10, §4.11 (T-01, T-07, T-09, T-11, T-14…T-18), §5.1, Lampiran A (checklist guidebook), dan `README.md` template AXIS.

Lingkup:
1. Audit & perbaiki halaman milik Track B: navigasi keyboard-only alur utama (login → ajukan pengaduan → admin aksi → lacak), fokus terlihat & focus trap dialog, Esc, label/ARIA, error `aria-live`, kontras (token hijau/amber), heading berurutan, alt text/ikon dekoratif `aria-hidden`. Responsif 360×800, 768×1024, 1440×900 tanpa horizontal scroll. Keadaan loading/empty/error + coba lagi di semua halaman B. Tidak ada `alert()/confirm()`.
2. Jalankan Lighthouse (Chrome DevTools/CLI) pada `/`, `/masuk`, `/app` (setelah login), `/admin`; catat skor Accessibility (target ≥ 90) & ringkasan di status/PR. Perbaiki temuan yang masuk akal.
3. Uji deep link SPA di preview Vercel: refresh `/verifikasi/VRF-...`, `/lacak/...`, `/app/surat/...`, `/pusat` tidak 404. Verifikasi `vercel.json`.
4. Finalisasi `README.md` mengikuti 11 bagian template AXIS: ringkasan, kategori, fitur, teknologi, alur, cara menjalankan (termasuk env, migrasi `db:push`, `seed`, `test:rls`), pengujian (ringkas hasil T-01…T-18 + tautan laporan), tautan live/repo/video (placeholder `[isi URL]` bila belum ada — jangan mengarang URL), akun demo (email + peran + wilayah, **TANPA kata sandi**; sebut kata sandi dikirim via kanal resmi), tim, lisensi (usulan MIT — konfirmasi manusia), atribusi library/aset. Jangan hapus bagian template.
5. Perbaiki bug kecil di file Track B; bug di file Track A jangan diedit—catat di status + pesan Track A.
6. Verifikasi akhir: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`; cek semua tautan internal dari header/footer/CTA tidak ada yang 404 (rute sesuai CONTRACT §4).

Definisi selesai: daftar perbaikan & bukti (Lighthouse, viewport, deep link) ada di PR/status, README final terisi, semua check lulus. Update `docs/status/track-b.md`, commit, push, buka PR. Laporkan sisa isu/risiko ke manusia untuk pengumpulan.
```

---

## Prompt Re-anchor (dipakai di sesi yang sama bila agent melenceng / review menemukan kekurangan)

```text
Re-anchor. Ikuti AGENTS.md dan docs/CONTRACT.md. Task saat ini: [B4/B5/...]. Branch: [nama branch].
Umpan balik reviewer yang harus diperbaiki (hanya ini dulu, jangan refactor lain):
1. [poin 1 + file/halaman]
2. [poin 2]
3. [poin 3]
Jangan mengubah file di luar kepemilikan Track B. Setelah selesai: jalankan `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test`, update docs/status/track-b.md, commit & push ke branch/PR yang sama, lalu laporkan ringkas (file diubah, hasil cek, sisa masalah).
```

## Prompt Perbaikan Cepat Setelah Review / Bug (sesi baru)

```text
Kamu agent Track B proyek LADESA. Baca AGENTS.md, docs/CONTRACT.md, docs/status/track-b.md, docs/status/track-a.md.
Bug/perbaikan yang diminta: [jelaskan 1–3 kalimat + langkah reproduksi + pesan error].
Batasi perubahan pada file Track B yang terkait saja. Jika akar masalah di file Track A, jangan edit—laporkan di status + jawaban.
Branch: [branch baru `b/fix-<slug>` dari main terbaru, atau branch PR yang sedang dibuka bila diminta].
Verifikasi dengan `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test`, update status, commit, push, buka PR (atau push ke PR yang sama). Laporan ringkas.
```
