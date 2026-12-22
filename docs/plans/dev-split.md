# Rencana Pembagian Kerja & Alur Integrasi — LADESA (2 developer + 2 agent)

Dokumen ini menjawab: **siapa mengerjakan apa, urutannya bagaimana, kapan merge, dan bagaimana memberi prompt ke agent**. Aturan main agent ada di `AGENTS.md`; detail teknis di `docs/CONTRACT.md`; perilaku produk di PRD.

## 1. Prinsip pembagian

- **Contract-first, vertical slice.** Kontrak (`docs/CONTRACT.md`) dibekukan di awal. Setiap track memiliki folder file sendiri sehingga dua branch jarang bentrok. Satu-satunya file bersama yang sering tersentuh adalah `docs/status/track-*.md` (terpisah per track).
- **Track A = "data & domain"**: seluruh backend (skema, RLS, RPC, seed, uji RLS) + modul **Surat**, **Bansos**, **Verifikasi publik**, **Dasbor Admin Pusat**.
- **Track B = "platform & pengalaman"**: scaffold/toolchain, design system, komponen workflow bersama, auth + shell + router, modul **Pengaduan**, modul **Aset**, **Portal publik & lacak**, **Dasbor/antrean Admin RT–RW & antrean Pusat**.
- Kedua track sama berat: A menanggung 4 modul di sisi database + 2 modul UI + 2 halaman; B menanggung fondasi UI + 2 modul UI + portal publik + antrean. Track A bergantung pada B untuk fondasi UI (B1–B3), Track B bergantung pada A untuk DB/RPC (A1–A2). Karena itu **Hari 0 wajib tuntas untuk fondasi kedua track**.
- Detail admin per modul hanya satu halaman: `/admin/{modul}/:id` (dipakai RT, RW, Pusat). Halaman daftar/kelola Pusat: `/pusat/{modul}` (pemilik sesuai modul).

## 2. Daftar task & branch

### Track A (branch `a/<nn>-<slug>`)

| Task | Branch | Isi utama | Deliverable / selesai bila |
| --- | --- | --- | --- |
| **A1** | `a/01-fondasi-db` | Migrasi SQL: ekstensi, enum, tabel, constraint, indeks, helper `auth_role/auth_rt_id/auth_rw_id`, RLS semua tabel, bucket Storage `pengaduan-foto` + policy; `scripts/seed.ts` (7 akun + data Lampiran B.3, timestamp relatif); `scripts/test-rls.ts` versi baca/tolak tulis; `src/types/database.types.ts` | `npm run seed` sukses; `npm run test:rls` lulus untuk T-02…T-05 (baca/tulis langsung); data seed tampil di SQL editor |
| **A2** | `a/02-rpc` | Semua RPC CONTRACT §7.1–7.3 + statistik (`statistik_publik`, `statistik_wilayah`, `statistik_dasbor`) + `layanan_publik`, `program_bansos_publik`, `aset_publik`, `ketersediaan_aset`; lengkapi `test:rls` (transisi, isolasi wilayah, kuota penuh, stok bentrok, nomor surat unik/berurutan, catatan wajib, akses anon) | `npm run test:rls` lulus semua; RPC publik bisa dipanggil anon |
| **A3** | `a/03-surat-verifikasi` | `src/features/surat/**` (`/app/surat*`, `/app/surat/:id/cetak`, `/pusat/surat`, `/admin/surat/:id`, form 6 jenis dari `jenis_surat.field_schema`, revisi/batal, cetak A4 + QR) & `src/features/verifikasi/**` (`/verifikasi`, `/verifikasi/:kode`) | Alur surat lengkap bahagia + revisi + tolak + batal; cetak A4; QR membuka verifikasi; T-06/T-08/T-17 |
| **A4** | `a/04-bansos` | `src/features/bansos/**` (`/app/bansos`, `/app/bansos/:programId/daftar`, `/app/bansos/pengajuan/:id`, `/pusat/bansos`, `/pusat/bansos/:programId`, `/admin/bansos/:id` + panel penyaluran Pusat) | Program buat/ubah/buka/tutup, daftar, verifikasi RT→RW→Pusat, kuota, catat penyaluran; T-10 |
| **A5** | `a/05-dasbor-pusat` | `src/features/dasbor-pusat/**` (`/pusat`): KPI, grafik distribusi status & tren 30 hari, tabel beban kerja RT/RW, daftar terlambat aktif, aktivitas terbaru dari `statistik_dasbor()` | Angka cocok dengan data (T-13); responsif; empty/error state |
| **A6** | `a/06-qa-backend` | Hardening & perbaikan bug A; uji konkurensi (2 approval Pusat bersamaan untuk bansos/aset/surat); audit bukti `docs/testing/RLS-REPORT.md`; bantu reset seed final | `test:rls` + uji konkurensi lulus; laporan bukti siap ditempel ke PDF ringkasan |

### Track B (branch `b/<nn>-<slug>`)

| Task | Branch | Isi utama | Deliverable / selesai bila |
| --- | --- | --- | --- |
| **B1** | `b/01-scaffold` | `package.json` (semua dependency & script CONTRACT §9), Vite/TS/Tailwind, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css` (token warna hijau-mint+amber, font Plus Jakarta Sans), `src/types/domain.ts` (persis CONTRACT §5), `src/lib/supabase.ts`, `src/lib/env.ts`, `.env.example`, `.gitignore`, ESLint/Prettier, `vercel.json` (SPA rewrite), `.github/workflows/ci.yml`, PR template, halaman placeholder sementara | `npm install && npm run build` lulus; PR di-merge **secepatnya** (target ≤ 60–90 menit) agar Track A bisa menjalankan seed |
| **B2** | `b/02-ui-shared` | `src/components/ui/**`, `src/components/workflow/**` (`StatusBadge`, `SlaBadge`, `Timeline`, `ApprovalPanel`, `PageHeader`, `EmptyState`, `ErrorState`, `StatCard`), `src/lib/{auth,format,sla,status,errors,query}.ts[x]` + unit test Vitest untuk fungsi murni | Semua export CONTRACT §8.1/8.3/8.4 ada (termasuk `AuthProvider`/`useAuth`); `npm run test` lulus; komponen aksesibel dasar |
| **B3** | `b/03-auth-shell-router` | `src/app/{router,guards,navigation}.tsx`, `src/layouts/{RoleShell,PublicLayout}.tsx`, `src/features/auth/**` (`/masuk` + 4 tombol masuk cepat memakai `useAuth` dari B2), `src/features/dasbor-warga/routes.tsx` (placeholder `/app`), `src/features/antrean-admin/routes.tsx` (placeholder `/admin`), halaman 404; `<Toaster/>` di App | Login/logout 4 peran berfungsi; guard mengalihkan benar; `/app` & `/admin` sementara tampil; router memuat `routes.tsx` fitur otomatis |
| **B4** | `b/04-pengaduan` | `src/features/pengaduan/**` (`/app/pengaduan*` dengan upload foto ≤2MB, `/admin/pengaduan/:id`, `/pusat/pengaduan`) + `src/features/dasbor-warga/**` finalisasi `/app` (ringkasan 4 modul, revisi, pintasan) | Pengaduan end-to-end dengan tanggapan wajib tiap tahap & foto privat; T-09; Warga dashboard final |
| **B5** | `b/05-aset` | `src/features/aset/**` (`/app/aset`, `/app/aset/baru` cek ketersediaan real-time, `/app/aset/:id`, `/admin/aset/:id`, `/pusat/aset` kelola katalog + daftar pinjam + tandai dipinjam/kembali) | Alur aset lengkap termasuk pengembalian wajib catatan; T-11 |
| **B6** | `b/06-publik-antrean` | `src/features/publik/**` (`/`, `/layanan`, `/bansos`, `/aset`, `/lacak`, `/lacak/:kode`) + `src/features/antrean-admin/**` (`/admin` penuh dengan `statistik_wilayah`, `/admin/antrean`, `/pusat/antrean`; opsional `/admin/riwayat`, `/pusat/riwayat`) | Portal publik + statistik + lacak; antrean gabungan RT/RW & Pusat dengan filter/cari/SLA; T-07, T-13 |
| **B7** | `b/07-qa-rilis` | Audit aksesibilitas keyboard/fokus/kontras, responsif 360/768/1440, perbaikan bug B, Lighthouse ≥ 90, uji deep link SPA di preview Vercel, finalisasi `README.md` mengikuti template AXIS, checklist T-01…T-18 UI | Semua halaman B lulus; README final; bukti Lighthouse & deep link |

> `/admin/riwayat`, `/pusat/riwayat`, `/app/profil` = **P2** (hanya jika semua gate utama selesai lebih awal). Jangan dikerjakan sebelum gate 5.

## 3. Gate & jadwal (target internal; deadline resmi 25 Des 23:59 WIB)

| Gate | Target | Syarat lulus |
| --- | --- | --- |
| **G0 — Persiapan** | 22 Des, sebelum mulai | Repo `desa-administrative` berisi template AXIS + PRD + handoff (`AGENTS.md`, `docs/CONTRACT.md`, `docs/plans/dev-split.md`, `prompts/`, status kosong), sudah di-push ke `main`; proyek Supabase + env dibuat; Vercel terhubung ke repo |
| **G1 — Fondasi terpasang** | 22 Des, EOD (target lebih awal: B1 ≤ 90 menit) | B1, B2, B3 merged + A1, A2 merged. Artinya: scaffold jalan, auth+shell+komponen shared tersedia, DB ter-seed, semua RPC + `test:rls` lulus. `/pusat` masih 404 (datang di A5) |
| **G2 — Integrasi siap** | 23 Des, pagi | Kedua developer sudah `git pull main`, `npm run seed` ulang, bisa login via tombol cepat, `npm run test:rls` lulus di mesin masing-masing |
| **G3 — Modul pertama** | 23 Des, EOD | A3 (Surat + verifikasi) & B4 (Pengaduan + dasbor Warga) merged dan bisa didemokan di preview Vercel |
| **G4 — Modul kedua** | 24 Des, siang | A4 (Bansos) & B5 (Aset) merged dan bisa didemokan |
| **G5 — Publik & dasbor** | 24 Des, EOD | A5 (Dasbor Pusat) & B6 (Portal publik + antrean admin) merged; semua rute di CONTRACT §4 ada (minus P2) |
| **G6 — Rilis** | 25 Des, sebelum 23:59 WIB | A6 & B7 selesai; seed final; deploy produksi dicek Incognito; README final; PDF 3–5 halaman; video ≤ 3 menit; kirim via kanal resmi sebelum batas |

**Alur harian:** pagi — sync `main`, baca dua status file, tentukan task sesuai gate; siang — cek progres 10 menit (apakah ada blocker/PR menggantung); sore — merge semua PR hari itu, deploy preview, smoke test bersama; malam — seed ulang bila perlu, update status, siapkan prompt task besok.

## 4. Alur kerja per task (untuk masing-masing orang)

1. **Sync:** `git checkout main && git pull`.
2. **Branch:** `git checkout -b a/03-surat-verifikasi` (atau branch B sesuai tabel).
3. **Buka sesi agent BARU.** Copy prompt task dari `prompts/track-a.md` / `prompts/track-b.md` (blok berpagar) ke agent. Tidak perlu menempel PRD. Jika ada info tambahan, isi di bagian "Konteks tambahan" paling atas (maks 3 baris).
4. **Agent bekerja:** membaca `AGENTS.md` → `CONTRACT.md` → status → bagian PRD yang ditunjuk → kode terkait; implementasi; commit; jalankan cek; update status file; push; buka PR.
5. **Review manusia (5–10 menit):**
   - Pastikan file yang diubah sesuai kepemilikan (`git diff --stat main...HEAD`).
   - Cek CI hijau + preview Vercel (bila ada) + ringkasan `test:rls` untuk task A.
   - Khusus migrasi/RLS/`src/app/**`/`package.json`/`CONTRACT.md`: baca diff lebih teliti.
   - Bila kurang: balas di sesi agent yang sama dengan **prompt re-anchor** (bagian bawah file prompt) — jangan menjelaskan ulang dari nol.
6. **Merge:** Squash & merge PR ke `main` setelah CI hijau. Hapus branch.
7. **Kabari track lain:** bila PR membuka dependency (mis. B2/B3, A1/A2), kirim pesan singkat + update status. Track lain cukup `git pull main` di awal task berikutnya (tidak perlu langsung rebase di tengah task kecuali konflik).
8. **Jangan** menumpuk 2 task dalam satu branch/sesi. Satu task = satu PR.

## 5. Urutan & ketergantungan (ringkas)

```
Hari 0 (22 Des)   [A] A1 fondasi DB ──► A2 RPC semua modul + test:rls
                  [B] B1 scaffold ──► B2 UI+workflow+lib ──► B3 auth+shell+router (login, /app & /admin placeholder)
                                        │                         │
Hari 1 (23 Des)   [A] A3 Surat + verifikasi ◄──(butuh B2,B3)     │
                  [B] B4 Pengaduan + dasbor Warga ◄──(butuh A1,A2 + B2,B3)
Hari 2 (24 Des)   [A] A4 Bansos ──► A5 Dasbor Pusat
                  [B] B5 Aset ──► B6 Portal publik + antrean admin (butuh A2; /pusat butuh A5)
Hari 3 (25 Des)   [A] A6 QA backend/RLS     [B] B7 QA frontend + README + rilis
```

**Aturan bila dependency belum merge:** kerjakan dulu bagian yang tidak bergantung (mis. B4 menulis form & halaman memakai tipe/RPC kontrak sebelum RPC A2 selesai; A3 menulis kerangka form/print sebelum B2 selesai). Jangan membuat salinan sementara komponen shared di folder fitur — tunggu atau minta Track B mempercepat export yang dibutuhkan. Jangan mengedit file track lain.

## 6. Titik integrasi wajib (checklist manusia)

- **Setelah B1 merge:** Track A menjalankan `npm install`; membuat `.env.local`; coba `npx supabase link --project-ref <ref>` + `npm run db:push` (atau SQL Editor) lalu `npm run seed`.
- **Setelah A1+A2 merge:** Track B menjalankan `npm run seed` di DB bersama; cek data seed di halaman placeholder; coba RPC publik via `/verifikasi` atau konsol Supabase. Minta A memberi tahu jika ada perubahan nama kolom (seharusnya tidak, sudah di kontrak).
- **Setelah B2+B3 merge:** Track A `git pull`, cek export di `src/components/ui/index.ts`, `src/components/workflow/index.ts`, `src/app/guards.tsx`; jalankan `npm run build`.
- **Setelah A3+B4 (G3):** smoke test bersama: login 4 peran, buat surat → setujui RT→RW→Pusat → cetak & verifikasi QR; buat pengaduan dengan & tanpa foto → tanggapan tiap tahap sampai selesai.
- **Setelah A4+B5 (G4):** smoke test bansos (kuota penuh) & aset (bentrok tanggal, kembali dengan catatan).
- **Setelah A5+B6 (G5):** buka semua tautan publik di Incognito, cek `/pusat` & `/admin` & `/app`; `npm run test:rls`; seed ulang; cek angka dasbor vs data.
- **G6:** deploy produksi Vercel dari `main`; isi env produksi (URL publik final di `VITE_PUBLIC_BASE_URL` agar QR benar); seed final; uji T-18; selesaikan README/PDF/video.

## 7. Rebalancing & cut list bila tertinggal

Deadline tidak bisa digeser. Bila gate meleset > 2 jam:

1. **Bagi ulang task kecil:** pemilik task yang selesai lebih dulu mengambil task track lain yang belum mulai **hanya jika file tidak tumpang tindih** (mis. B mengerjakan halaman `/pusat/surat`? Tidak disarankan kecuali mendesak; lebih baik A memberi PR fix kecil di file sendiri berdasarkan review B).
2. **Prioritas isi task:** alur bahagia + revisi/tolak/batal + validasi + RLS + cetak/verifikasi + dasbor inti **dulu**; P2 (riwayat, profil, badge SLA tahap lampau di linimasa, Playwright otomatis) dipotong lebih dulu.
3. **Cut list berurutan (hanya dengan persetujuan manusia):**
   - Potong `/admin/riwayat`, `/pusat/riwayat`, `/app/profil` (P2).
   - Potong Playwright/e2e otomatis (cukup checklist manual + `test:rls`).
   - Sederhanakan grafik dasbor Pusat menjadi kartu KPI + 1 grafik tren + tabel beban kerja (tetap pakai `statistik_dasbor()`).
   - Bila Supabase Storage bermasalah: nonaktifkan unggah foto (P1) dengan menyembunyikan input foto dan tetap mengizinkan pengaduan tanpa foto — catat di status + README.
   - Jangan potong: RLS, 4 modul, chain approval, nomor surat/QR, kuota/stok, portal publik, dasbor, seed, login cepat.
4. **Komunikasi:** setiap pemotongan/perubahan scope ditulis di status + pesan ke pasangan, dan (bila menyangkut perilaku PRD) dicatat sebagai revisi kecil di catatan rilis/README.

## 8. Protokol hemat token (kedua orang)

- Jangan pernah menempel PRD penuh atau isi file panjang ke prompt/chat. Prompt task sudah menunjuk path + heading PRD. Untuk menambah konteks, tulis maksimal 3 baris fakta baru (mis. "RPC X mengembalikan field Y").
- Satu task satu sesi baru. Jangan memakai satu sesi untuk 3 task.
- Saat agent selesai, minta laporan ringkas (file utama, hasil test, blocker) — sudah diatur di prompt.
- Saat mereview, lihat `git diff --stat` dan file yang relevan saja; jangan minta agent mencetak seluruh file.
- Komunikasi antar-track lewat `docs/status/*.md` (maks 12 baris) + pesan singkat; hindari menjelaskan ulang kontrak di chat.
- Jika agent mulai mengulang-ulang error, hentikan sesi dan mulai sesi baru dengan prompt re-anchor + 5–10 baris error terakhir.
- Simpan kredensial/env hanya di `.env.local` dan dashboard Vercel/Supabase; jangan pernah menempel ke prompt/PR/README.

## 9. Pembagian deliverable non-kode (G6)

| Deliverable | Penanggung jawab | Catatan |
| --- | --- | --- |
| README final (11 bagian template) | B (B7) + review A | Akun demo tanpa kata sandi; kata sandi dikirim via kanal resmi |
| `docs/testing/RLS-REPORT.md` + matriks T-01…T-18 | A (A6) + B melengkapi bukti UI | Ringkas, siap dilampirkan ke PDF |
| PDF ringkasan 3–5 halaman | manusia (dibagi: A bagian teknis/RLS, B bagian UI/UX & screenshot) | Draf mulai 24 Des malam |
| Video demo ≤ 3 menit | manusia (satu orang merekam, satu menyiapkan skrip) | Rekam dari aplikasi live, bukan slideshow |
| Seed final + reset data | A | Jalankan sebelum penilaian; jangan seed saat demo/judging |
| Kirim akun demo ke panitia | manusia | Kanal resmi/privat, bukan README publik |
