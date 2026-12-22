# Prompt Track A — Backend, Surat, Bansos, Verifikasi, Dasbor Pusat

Cara pakai: buka **sesi agent baru** di root repo `desa-administrative`, lalu copy **satu blok berpagar** sesuai task. Ganti bagian `Konteks tambahan` hanya bila ada info baru (maks 3 baris). Jangan menempel PRD.

---

## Prompt A1 — Fondasi Database, RLS, Seed, Uji RLS Dasar

```text
Kamu adalah agent implementasi Track A proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-a.md, docs/status/track-b.md.

Konteks tambahan: (isi hanya bila ada; jika kosong hapus baris ini)

TASK A1 — Fondasi database, RLS, Storage, seed, uji RLS dasar.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b a/01-fondasi-db`.

Baca PRD hanya bagian: §4.3, §4.4, §4.6, §4.7, §4.9, §4.11, §2.1–2.2, dan Lampiran B. (Gunakan grep heading lalu read offset/limit; JANGAN baca seluruh PRD.)

Lingkup (hanya file milik Track A):
1. Migrasi SQL di `supabase/migrations/` (urut, idempoten bila memungkinkan):
   - Ekstensi yang perlu (mis. pgcrypto untuk gen_random_bytes; skema extensions).
   - Enum & tabel persis CONTRACT §5/PRD §4.3: rw, rt, profiles, jenis_surat, surat_pengajuan, pengaduan, bansos_program, bansos_pendaftaran, aset, peminjaman_aset, audit_log, nomor_surat_counter. Semua id pengajuan/program/aset/master UUID default gen_random_uuid(); `audit_log.id` bigint identity; `timestamptz` untuk waktu; CHECK/UNIQUE/FK/index sesuai PRD (status, return_stage hanya saat revisi, field terbit hanya saat disetujui, kuota > 0, stok >= 0, tanggal_selesai >= tanggal_mulai, UNIQUE(program_id, warga_id), UNIQUE kode_resi, nomor_surat, kode_verifikasi). FK warga_id → profiles.id (beri nama constraint default agar embed PostgREST `profiles!warga_id` bekerja), profiles.rt_id → rt.id, profiles.rw_id → rw.id, rt.rw_id → rw.id.
   - Helper SECURITY DEFINER STABLE dengan search_path dikunci: auth_role(), auth_rt_id(), auth_rw_id().
   - RLS deny-by-default di SEMUA tabel domain sesuai matriks PRD §4.4: SELECT warga milik sendiri; admin_rt hanya RT-nya; admin_rw hanya RW-nya; admin_pusat semua; profiles select sesuai wilayah + update kolom kontak milik sendiri (opsional); audit_log select mengikuti akses pengajuannya; TIDAK ADA policy INSERT/UPDATE/DELETE langsung untuk tabel pengajuan/audit; anon tidak bisa baca tabel dasar; master `jenis_surat` boleh SELECT authenticated.
   - Bucket Storage privat `pengaduan-foto` + policy storage.objects: warga upload/select hanya folder `{auth.uid()}/...`; select oleh admin_rt/admin_rw hanya untuk foto pengaduan di wilayahnya (cek `pengaduan.foto_path = objects.name` join profiles), admin_pusat semua; anon ditolak. Batas ukuran/mime di bucket.
   - Seed master wilayah (RW 01/02, RT 001–004) + 6 `jenis_surat` (kode, nama, deskripsi, persyaratan, field_schema sesuai tabel field wajib PRD §2.5, template_body ringkas). Bentuk field_schema bebas asal lengkap dan dipakai konsisten nanti; jelaskan singkat bentuknya di status/PR.
2. `scripts/seed.ts` (dipanggil `npm run seed`, gunakan `dotenv` membaca `.env.local`): idempoten; kosongkan tabel domain sesuai urutan FK; pastikan 7 akun demo CONTRACT §3 ada di auth.users via service role (create/update password `DEMO_PASSWORD`, email_confirm true) tanpa menghapus user; isi profiles (nama, NIK dummy 16 digit unik, alamat fiktif, rt/rw, role sesuai CONTRACT §3 + 12 warga total 3 per RT); isi data minimal sesuai PRD Lampiran B.3 dengan variasi status, SLA (timestamp relatif terhadap waktu seed: ada tepat/mendekati/terlambat), audit_log konsisten untuk tiap pengajuan, 1 surat `disetujui` dengan nomor & kode verifikasi contoh, program bansos buka+tertutup, aset beragam termasuk stok 0/nonaktif, peminjaman dengan irisan tanggal & 1 dipinjam lewat tanggal selesai, pengaduan dengan foto_path contoh (boleh tanpa objek fisik; pastikan UI tahan bila signed URL gagal) dan tanpa foto. Jangan mencetak password ke log. Cetak ringkasan jumlah data.
3. `scripts/test-rls.ts` (dipanggil `npm run test:rls`, gunakan `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DEMO_PASSWORD`, service role untuk fixture/cleanup): uji baca/tolak tulis: token anon ditolak baca semua tabel domain & storage; tiap peran hanya melihat barisnya (Warga 1 vs Warga 2; RT 001 vs RT 003; RW 01 vs RW 02; Pusat semua); percobaan INSERT/UPDATE/DELETE langsung ke tabel pengajuan/audit via API ditolak; audit_log tidak bisa diubah/dihapus. Print PASS/FAIL per kasus, exit code 1 bila ada gagal, dan bersihkan data uji yang dibuat.
4. `src/types/database.types.ts` (generate via `npm run db:types` bila CLI siap; jika tidak, tulis manual sesuai skema). Jangan mengimpor file ini dari file Track B.

Prasyarat lingkungan: `.env.local` sudah diisi manusia (jangan mengarang kredensial). Jika `package.json`/`.env.example` dari Track B (B1) belum ada di main: tulis migrasi & skrip dulu, lalu cek `git fetch origin` dan rebase setelah B1 merge; jika kredensial DB belum tersedia, selesaikan kode dan catat blocker di status. Terapkan migrasi dengan `npm run db:push` (atau SQL Editor berurutan bila CLI bermasalah) — jika kamu tidak punya akses DB, jangan klaim sudah teruji; tulis langkah yang sudah/belum dijalankan.

Definisi selesai: seed berhasil + `npm run test:rls` lulus (atau blocker tercatat jelas), `npm run lint`, `npm run typecheck`, `npm run build` lulus. Update `docs/status/track-a.md`, commit, push, buka PR ke main dengan ringkasan + hasil test. Jangan edit file milik Track B. Jangan lanjut ke RPC/UI (itu A2/A3).
```

---

## Prompt A2 — Semua RPC Domain, Publik, Statistik + Uji RLS Lengkap

```text
Kamu adalah agent implementasi Track A proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-a.md, docs/status/track-b.md.

Konteks tambahan: (isi hanya bila ada)

TASK A2 — RPC transisi semua modul, RPC publik & statistik, perluasan uji RLS.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b a/02-rpc`.

Baca PRD hanya bagian: §2.4, §2.5, §2.6, §2.7, §2.8, §2.9, §2.10, §4.5, §4.6, §4.7, §4.9, §4.11. Baca CONTRACT §7 lengkap (signature, payload, bentuk JSON, kode error).

Lingkup (hanya file milik Track A):
1. Migrasi SQL baru di `supabase/migrations/` berisi semua fungsi RPC SECURITY DEFINER (search_path dikunci, validasi ulang peran/wilayah/status/keanggotaan, kunci baris `FOR UPDATE`, audit_log ditulis dalam transaksi yang sama, `RAISE EXCEPTION 'KODE|Pesan'`):
   - Warga: ajukan_surat, ajukan_pengaduan, daftar_bansos, ajukan_peminjaman, kirim_revisi, batalkan_pengajuan.
   - Aksi admin: aksi_surat, aksi_pengaduan (catatan wajib 10–500 untuk semua aksi), aksi_bansos (kuota atomik), aksi_peminjaman (cek ulang ketersediaan atomik).
   - Master & siklus: kelola_program_bansos, catat_penyaluran_bansos, kelola_aset, tandai_dipinjam, tandai_dikembalikan.
   - Publik: verifikasi_surat, lacak_pengajuan, layanan_publik, program_bansos_publik, aset_publik, statistik_publik, statistik_wilayah, statistik_dasbor. Bentuk JSON PERSIS CONTRACT §7.3; definisi angka PERSIS PRD §2.10 & §4.7.
   - Ketersediaan aset untuk warga login: `ketersediaan_aset(p_aset_id uuid, p_tanggal_mulai date, p_tanggal_selesai date)` → `{stok_total, terpakai, tersedia, aktif}` (authenticated; rumus & error PERSIS CONTRACT §7.3).
   - Kode resi `LDS-{SRT|ADU|BNS|ASET}-{YYMM}-{6}` (WIB, alfabet tanpa karakter ambigu), kode verifikasi `VRF-XXXX-XXXX`, nomor surat `DS-SM/{KODE}/{YEAR}/{0001}` dengan counter terkunci atomik dan unik; generate sampai tidak bentrok.
   - Grant/revoke: RPC aksi hanya `authenticated`; RPC publik ke `anon, authenticated`; revoke dari public.
   - Validasi payload surat sesuai jenis (field wajib, konfirmasi_persyaratan true, tanggal lahir tidak di masa depan, penghasilan >= 0, dll.); pengaduan (kategori valid, judul 5–100, deskripsi 20–2000, patokan_lokasi <= 200, foto_path harus diawali `{uid}/` bila ada); bansos (alasan 20–1000, penghasilan >=0, tanggungan >=0, program dibuka & hari ini WIB dalam periode, belum mendaftar); aset (jumlah 1..stok_total, tanggal valid, keperluan 10–500, aset aktif & stok > 0, ketersediaan rentang tanggal). Semua error memakai kode CONTRACT §7.4 + pesan Indonesia yang ramah.
2. Perluas `scripts/test-rls.ts` agar mencakup: transisi bahagia tiap modul via RPC sebagai peran yang benar; isolasi wilayah (RT/RW salah ditolak); warga lain tidak bisa aksi/revisi/batal; catatan revisi/tolak/pengaduan kosong ditolak; bansos kuota penuh ditolak; dua approval Pusat bersamaan tidak melampaui kuota/stok (bisa pakai Promise.all terhadap RPC); nomor surat unik & berurutan; kode resi & verifikasi unik; verifikasi_surat/lacak_pengajuan/statistik publik sebagai anon tidak membocorkan PII; angka statistik_publik/statistik_dasbor konsisten dengan hitungan langsung. Data uji dibersihkan di akhir (atau catat bahwa `npm run seed` perlu dijalankan ulang setelahnya).
3. Regenerasi `src/types/database.types.ts` bila perlu.

Definisi selesai: migrasi terpasang di DB, `npm run seed` lalu `npm run test:rls` lulus semua, `npm run lint`, `npm run typecheck`, `npm run build` lulus. Update `docs/status/track-a.md` (cantumkan ringkasan hasil test + daftar RPC siap), commit, push, buka PR. Jangan mengerjakan UI (itu A3–A5) dan jangan edit file Track B.
```

---

## Prompt A3 — Modul Surat + Verifikasi Publik

```text
Kamu adalah agent implementasi Track A proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-a.md, docs/status/track-b.md (pastikan status Track B menunjukkan B1–B3 sudah merged; jika belum, cek file yang tersedia dan kerjakan bagian yang tidak bergantung dulu).

Konteks tambahan: (isi hanya bila ada)

TASK A3 — Modul Surat end-to-end + halaman verifikasi publik.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b a/03-surat-verifikasi`.

Baca PRD hanya bagian: §2.4, §2.5, §2.9, §2.10, §2.12 (US-03, US-04, US-06, US-07, US-08, US-21, US-22), §2.13, §4.10, §4.11 (T-06, T-08, T-14, T-15, T-17). Baca CONTRACT §4, §5, §6, §7, §8, §9.

Lingkup (hanya folder milik Track A):
1. `src/features/surat/**` termasuk `routes.tsx` (export `routes: RouteObject[]`, path absolut):
   - Warga: `/app/surat` (daftar + status + SlaBadge + kode resi), `/app/surat/baru` (pilih 6 jenis, tampilkan persyaratan sebagai checklist + konfirmasi ketersediaan dokumen, form field per jenis mengikuti `jenis_surat.field_schema` via React Hook Form + Zod atau validasi setara, data pemohon read-only dari profil, error per field + ringkasan + fokus ke error pertama), `/app/surat/:id` (detail: data, status, kode resi, SlaBadge, Timeline audit_log dengan catatan admin, form Kirim Revisi bila `revisi` — kembali ke tahap peminta, tombol Batalkan dengan ConfirmDialog bila diizinkan, tombol menuju cetak bila `disetujui` + tampilkan nomor surat, kode verifikasi, QR).
   - `/app/surat/:id/cetak`: halaman cetak A4 berkop Desa Sumbermakmur, nomor surat, isi surat sesuai jenis (dari data + template), data pemohon, tanggal terbit, penanda tangan (Kepala Desa Sumbermakmur dari `layanan_publik()` / profile penandatangan yang tersedia — jangan hardcode nama jika bisa diambil dari RPC), QR dari library `qrcode` berisi `${VITE_PUBLIC_BASE_URL}/verifikasi/{kode_verifikasi}` (fallback `window.location.origin` bila env kosong), kode verifikasi, penanda "Contoh Dokumen Simulasi LADESA", tombol Cetak / Simpan PDF (`window.print()`), CSS `@media print` menyembunyikan chrome aplikasi. Sembunyikan/tolak bila belum `disetujui`.
   - Admin: `/admin/surat/:id` (semua peran admin; data pemohon + isi surat + Timeline audit_log + SlaBadge + `ApprovalPanel jenis="surat"` dari Track B; bila sudah terbit tampilkan nomor, kode verifikasi, tautan cetak/verifikasi).
   - Pusat: `/pusat/surat` (daftar semua surat dengan filter status, jenis, rentang tanggal, pencarian nama/kode resi/kode verifikasi; tautan ke `/admin/surat/:id`).
   - Semua halaman: loading/empty/error + coba lagi, responsif 360–1440, keyboard accessible. Transisi HANYA lewat RPC (ajukan_surat, aksi_surat, kirim_revisi, batalkan_pengajuan) — jangan `.insert/.update/.delete`.
2. `src/features/verifikasi/**` termasuk `routes.tsx`: `/verifikasi` (input kode `VRF-XXXX-XXXX`, submit → navigasi `/verifikasi/:kode`) dan `/verifikasi/:kode` (panggil RPC `verifikasi_surat`; tampil status keabsahan, jenis, nomor, tanggal terbit, desa, nama disamarkan; tidak ada NIK/alamat/field; kode tidak ditemukan → pesan netral; gunakan `withPublic` dan komponen UI/workflow bersama).
3. Jangan mengedit file Track B. Jika ada export shared yang kurang/tidak sesuai kontrak, pakai komponen lokal di folder fitur untuk sementara dan catat di status untuk dikoordinasikan (jangan mengubah file B).

Definisi selesai: alur surat (ajukan → setujui RT → RW → Pusat → terbit → cetak → QR → verifikasi) berjalan di dev/preview; revisi & tolak & batal berfungsi; `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test` lulus; `npm run test:rls` tetap lulus. Update `docs/status/track-a.md`, commit, push, buka PR + screenshot desktop & mobile. Jangan lanjut ke Bansos (A4).
```

---

## Prompt A4 — Modul Bansos

```text
Kamu adalah agent implementasi Track A proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-a.md, docs/status/track-b.md.

Konteks tambahan: (isi hanya bila ada)

TASK A4 — Modul Bantuan Sosial (Bansos) end-to-end.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b a/04-bansos`.

Baca PRD hanya bagian: §2.4, §2.7, §2.9, §2.10, §2.12 (US-03, US-04, US-11, US-12, US-13, US-21, US-22), §4.10, §4.11 (T-10, T-13, T-14, T-15). Baca CONTRACT §4, §5, §6, §7, §8.

Lingkup (hanya `src/features/bansos/**`):
1. `src/features/bansos/routes.tsx` + halaman:
   - Warga: `/app/bansos` (daftar program via `program_bansos_publik()` + status kuota terisi/total, periode, buka/tutup, tombol daftar aktif hanya bila buka & hari ini WIB dalam periode dan belum pernah mendaftar di program itu — cek pendaftaran milik sendiri via SELECT), `/app/bansos/:programId/daftar` (form alasan 20–1000, penghasilan >=0, tanggungan >=0, kondisi khusus opsional; identitas read-only; panggil `daftar_bansos`; tampilkan error ramah bila `SUDAH_MENDAFTAR`/`PENDAFTARAN_DITUTUP`), `/app/bansos/pengajuan/:id` (detail pendaftaran: status, kode resi, SlaBadge, Timeline audit_log, data, form Kirim Revisi via `kirim_revisi('bansos', ...)`, Batalkan via `batalkan_pengajuan('bansos', ...)`, info penyaluran bila `tersalurkan`).
   - Admin: `/admin/bansos/:id` (detail pendaftaran + data pemohon + program + Timeline + SlaBadge + `ApprovalPanel jenis="bansos"`; khusus Admin Pusat saat status `disetujui`: panel "Catat Penyaluran" dengan tanggal (wajib, <= hari ini WIB) & catatan opsional → `catat_penyaluran_bansos`; saat `menunggu_pusat` tampilkan info sisa kuota program bila tersedia).
   - Pusat: `/pusat/bansos` (daftar program + status buka/tutup + kuota terisi/total + tombol Buat Program, Ubah bila belum ada pendaftaran, Buka/Tutup; form dialog/panel validasi lengkap, panggil `kelola_program_bansos`) dan `/pusat/bansos/:programId` (detail program + daftar pendaftar dengan filter status + ringkasan kuota + tautan ke `/admin/bansos/:id`).
   - Semua halaman: loading/empty/error + coba lagi, responsif, keyboard accessible. Semua tulis lewat RPC.
2. Jangan mengedit file Track B. Jangan menambah fitur di luar PRD §2.7.

Definisi selesai: alur bansos lengkap (buat/buka program → daftar → setujui RT → RW → Pusat → catat penyaluran; kuota penuh ditolak; revisi/tolak/batal; ubah program terkunci bila ada pendaftaran) berjalan; `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test` lulus; `npm run test:rls` lulus. Update `docs/status/track-a.md`, commit, push, buka PR + screenshot. Jangan lanjut ke dasbor Pusat (A5).
```

---

## Prompt A5 — Dasbor Analitik Admin Pusat

```text
Kamu adalah agent implementasi Track A proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-a.md, docs/status/track-b.md.

Konteks tambahan: (isi hanya bila ada)

TASK A5 — Halaman `/pusat` (dasbor analitik Admin Pusat).
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b a/05-dasbor-pusat`.

Baca PRD hanya bagian: §2.10, §2.12 (US-20, US-21, US-22), §4.7, §4.10, §4.11 (T-13, T-15). Baca CONTRACT §4, §7.3 (statistik_dasbor), §8.

Lingkup (hanya `src/features/dasbor-pusat/**`):
1. `routes.tsx` + halaman `/pusat` memakai `withShell(['admin_pusat'], ...)` dan RPC `statistik_dasbor()` (satu sumber angka; jangan hardcode/agregasi ulang di frontend):
   - Kartu KPI: total pengajuan (per modul & total), menunggu tahap Pusat, terlambat aktif, selesai (final sukses), rata-rata waktu proses (formatJam, null → "—"), tingkat persetujuan (formatPersen, null → "—").
   - Grafik tren 30 hari (line/area) dan distribusi status per modul (bar bertumpuk/kelompok) memakai recharts + wrapper responsif.
   - Tabel/grafik beban kerja per RT/RW: total, menunggu, rata-rata waktu respons (jam, null → "—"), sorot wilayah dengan beban/terlambat tinggi tanpa mengandalkan warna saja.
   - Daftar pengajuan terlambat aktif (tautan ke `/admin/{jenis_layanan}/:id`) dan aktivitas terbaru (10 audit_log).
   - Pintasan ke `/pusat/antrean`, `/pusat/surat`, `/pusat/pengaduan`, `/pusat/bansos`, `/pusat/aset`.
   - Loading skeleton, error + coba lagi (React Query refetch), data kosong yang jelas, responsif 360–1440, aksesibel (grafik punya ringkasan teks/tabel pendamping).
2. Jangan mengedit file Track B.

Definisi selesai: `/pusat` tampil dan angkanya cocok dengan data seed (cek manual beberapa angka terhadap SQL/seed); `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test` lulus. Update `docs/status/track-a.md`, commit, push, buka PR + screenshot desktop & mobile.
```

---

## Prompt A6 — QA & Hardening Backend/RLS

```text
Kamu adalah agent implementasi Track A proyek LADESA (repo ini). Baca dulu berurutan: AGENTS.md, docs/CONTRACT.md, docs/status/track-a.md, docs/status/track-b.md.

Konteks tambahan: (isi hanya bila ada; sebutkan bug/PR yang perlu diperbaiki)

TASK A6 — QA backend, uji konkurensi, bukti RLS, perbaikan bug Track A.
Branch: dari main terbaru → `git checkout main && git pull && git checkout -b a/06-qa-backend`.

Baca PRD hanya bagian: §2.4, §2.10, §4.4, §4.5, §4.7, §4.9, §4.11 (T-02…T-13), §5.1. Baca CONTRACT §6, §7.

Lingkup:
1. Jalankan `npm run seed` lalu `npm run test:rls`; tambahkan kasus yang belum tercakup: dua approval Pusat bersamaan untuk bansos (kuota 1) & aset (stok bentrok) & surat (nomor unik), percobaan eskalasi peran/wilayah via RPC langsung, akses anon ke Storage, RPC publik dengan input aneh/kosong, konsistensi `statistik_publik`/`statistik_wilayah`/`statistik_dasbor` dengan hitungan langsung. Pastikan skrip membersihkan data uji.
2. Perbaiki bug yang ditemukan di file milik Track A (SQL/RPC/seed/`src/features/{surat,bansos,verifikasi,dasbor-pusat}`). Untuk bug di file Track B, jangan edit—catat di status + pesan ke Track B.
3. Tulis `docs/testing/RLS-REPORT.md`: tabel kasus uji (ID, skenario, peran, hasil PASS/FAIL, bukti singkat), ringkasan hasil T-02…T-13, catatan seed & cara menjalankan ulang.
4. Verifikasi ulang setelah perbaikan: `npm run test:rls`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test`.
5. Jika waktu tersisa: perbaiki temuan aksesibilitas/cetak pada halaman Track A, dan bantu siapkan data seed final yang meyakinkan untuk demo (variasi status, contoh terlambat/mendekati, surat terbit contoh).

Definisi selesai: semua check lulus, laporan bukti tertulis, status diperbarui, PR di-merge. Jangan menambah fitur baru.
```

---

## Prompt Re-anchor (dipakai di sesi yang sama bila agent melenceng / review menemukan kekurangan)

```text
Re-anchor. Ikuti AGENTS.md dan docs/CONTRACT.md. Task saat ini: [A3/A4/...]. Branch: [nama branch].
Umpan balik reviewer yang harus diperbaiki (hanya ini dulu, jangan refactor lain):
1. [poin 1 + file/halaman]
2. [poin 2]
3. [poin 3]
Jangan mengubah file di luar kepemilikan Track A. Setelah selesai: jalankan `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test` (dan `npm run test:rls` bila menyentuh SQL/RPC), update docs/status/track-a.md, commit & push ke branch/PR yang sama, lalu laporkan ringkas (file diubah, hasil cek, sisa masalah).
```

## Prompt Perbaikan Cepat Setelah Review / Bug (sesi baru)

```text
Kamu agent Track A proyek LADESA. Baca AGENTS.md, docs/CONTRACT.md, docs/status/track-a.md, docs/status/track-b.md.
Bug/perbaikan yang diminta: [jelaskan 1–3 kalimat + langkah reproduksi + pesan error].
Batasi perubahan pada file Track A yang terkait saja. Jika akar masalah di file Track B, jangan edit—laporkan di status + jawaban.
Branch: [branch baru `a/fix-<slug>` dari main terbaru, atau branch PR yang sedang dibuka bila diminta].
Verifikasi dengan cek yang relevan (lint/typecheck/build/test, dan test:rls bila SQL/RPC), update status, commit, push, buka PR (atau push ke PR yang sama). Laporan ringkas.
```
