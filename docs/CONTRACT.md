# CONTRACT.md — Kontrak Kerja Track A × Track B (LADESA v1)

Dokumen ini **mengikat** kedua track. Nama rute, kolom, signature RPC, tipe, dan export shared tidak boleh diubah tanpa kesepakatan. Untuk perilaku bisnis, rujuk PRD (`docs/plans/2026-12-22-ladesa-prd.md`) bagian terkait.

## 1. Ringkasan teknis

- SPA: React 18+ + Vite + TypeScript strict + Tailwind CSS + React Router (`createBrowserRouter`) + TanStack Query v5 + React Hook Form + Zod + lucide-react + recharts + qrcode + sonner.
- Backend: Supabase (Postgres, RLS, RPC `SECURITY DEFINER`, Auth email+password, Storage privat `pengaduan-foto`).
- Desa fiktif: **Desa Sumbermakmur, Kec. Sukamaju, Kab. Cendana**. RW 01 (RT 001, RT 002), RW 02 (RT 003, RT 004).
- Waktu: DB `timestamptz` UTC; tampilan `Asia/Jakarta` (WIB). Kolom `date` disimpan `YYYY-MM-DD`.

## 2. Environment

`.env.local` (git-ignored; salin dari `.env.example`, diisi bersama secara privat):

| Variabel | Dipakai | Isi |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | frontend, scripts | URL proyek Supabase |
| `VITE_SUPABASE_ANON_KEY` | frontend, scripts | anon/publishable key |
| `VITE_DEMO_PASSWORD` | frontend | kata sandi akun demo untuk tombol masuk cepat (demo-only; wajar ter-bundle, bukan rahasia server) |
| `VITE_PUBLIC_BASE_URL` | frontend (QR) | origin publik tanpa slash akhir, mis. `https://ladesa.vercel.app`; dev `http://localhost:5173` |
| `SUPABASE_URL` | scripts | sama dengan `VITE_SUPABASE_URL` |
| `SUPABASE_ANON_KEY` | scripts | sama dengan `VITE_SUPABASE_ANON_KEY` |
| `SUPABASE_SERVICE_ROLE_KEY` | scripts (seed/test cleanup) | **hanya lokal/CI, JANGAN pernah `VITE_*`** |
| `DEMO_PASSWORD` | scripts (seed/login test) | harus sama dengan `VITE_DEMO_PASSWORD` |

## 3. Akun demo & seed

| Peran | Nama (fiktif) | Email | Wilayah | Masuk cepat |
| --- | --- | --- | --- | --- |
| Warga | Budi Santoso | `warga1@ladesa.demo` | RT 001 / RW 01 | Ya |
| Warga | Siti Aminah | `warga2@ladesa.demo` | RT 003 / RW 02 | Tidak |
| Admin RT | Andi Pratama | `admin.rt001@ladesa.demo` | RT 001 | Ya |
| Admin RT | Dewi Lestari | `admin.rt003@ladesa.demo` | RT 003 | Tidak |
| Admin RW | Rina Wulandari | `admin.rw01@ladesa.demo` | RW 01 | Ya |
| Admin RW | Agus Salim | `admin.rw02@ladesa.demo` | RW 02 | Tidak |
| Admin Pusat | Suryadi | `admin.pusat@ladesa.demo` | Desa | Ya |

- Semua akun memakai `DEMO_PASSWORD`. Seed idempoten: kosongkan tabel domain (urutan FK) lalu isi ulang; jangan hapus `auth.users` (cukup pastikan user ada & reset password).
- Komposisi seed minimum: lihat PRD Lampiran B.3; timestamp relatif terhadap waktu seed agar contoh SLA tepat/mendekati/terlambat selalu ada. `audit_log` konsisten untuk setiap pengajuan seed.
- Seed membuat minimal 1 surat `disetujui` dengan nomor + kode verifikasi contoh agar QR/verifikasi bisa didemokan.

## 4. Rute & kepemilikan

Semua rute fitur didefinisikan di `src/features/<fitur>/routes.tsx` sebagai:
```ts
import type { RouteObject } from 'react-router-dom';
export const routes: RouteObject[] = [ /* path absolut */ ];
```
Router B memuat otomatis `import.meta.glob('/src/features/*/routes.tsx', { eager: true })`. Halaman ber-shell memakai `withShell([...], <Page/>)`; halaman publik memakai `withPublic(<Page/>)` (keduanya dari `@/app/guards`, dibuat Track B).

| Rute | Akses | Fitur / pemilik | Isi singkat |
| --- | --- | --- | --- |
| `/masuk` | publik | `auth` (B) | login + 4 tombol masuk cepat |
| `/` | publik | `publik` (B) | beranda: profil desa, statistik publik, program bansos, katalog aset |
| `/layanan` | publik | `publik` (B) | informasi 4 layanan, 6 jenis surat + syarat, alur, SLA |
| `/bansos` | publik | `publik` (B) | daftar program (`program_bansos_publik`) |
| `/aset` | publik | `publik` (B) | katalog aset (`aset_publik`) |
| `/verifikasi`, `/verifikasi/:kode` | publik | `verifikasi` (A) | verifikasi surat via `verifikasi_surat` |
| `/lacak`, `/lacak/:kode` | publik | `publik` (B) | lacak kode resi via `lacak_pengajuan` |
| `/app` | warga | `dasbor-warga` (B) | ringkasan pengajuan saya per modul, revisi, pintasan |
| `/app/surat`, `/app/surat/baru`, `/app/surat/:id` | warga | `surat` (A) | daftar, formulir 6 jenis, detail + revisi/batal |
| `/app/surat/:id/cetak` | warga | `surat` (A) | pratinjau cetak A4 + QR + tombol cetak (`window.print()`) |
| `/app/pengaduan`, `/app/pengaduan/baru`, `/app/pengaduan/:id` | warga | `pengaduan` (B) | daftar, formulir + foto, detail + revisi/batal |
| `/app/bansos`, `/app/bansos/:programId/daftar`, `/app/bansos/pengajuan/:id` | warga | `bansos` (A) | daftar program + status kuota, formulir, detail |
| `/app/aset`, `/app/aset/baru`, `/app/aset/:id` | warga | `aset` (B) | katalog + ketersediaan, formulir pinjam, detail + revisi/batal |
| `/admin` | admin_rt, admin_rw | `antrean-admin` (B) | dasbor wilayah (`statistik_wilayah`) |
| `/admin/antrean` | admin_rt, admin_rw | `antrean-admin` (B) | antrean gabungan 4 modul + filter + cari, urut tenggat |
| `/admin/surat/:id` | admin_rt, admin_rw, admin_pusat | `surat` (A) | detail + linimasa + `ApprovalPanel` |
| `/admin/pengaduan/:id` | admin_rt, admin_rw, admin_pusat | `pengaduan` (B) | detail + foto + linimasa + `ApprovalPanel` |
| `/admin/bansos/:id` | admin_rt, admin_rw, admin_pusat | `bansos` (A) | detail pendaftaran + linimasa + `ApprovalPanel` + catat penyaluran (Pusat) |
| `/admin/aset/:id` | admin_rt, admin_rw, admin_pusat | `aset` (B) | detail + linimasa + `ApprovalPanel` + tandai dipinjam/kembali (Pusat) |
| `/admin/riwayat` | admin_rt, admin_rw | `antrean-admin` (B) | **P2 opsional**: audit log tindakan di wilayahnya |
| `/pusat` | admin_pusat | `dasbor-pusat` (A) | dasbor analitik (`statistik_dasbor`) |
| `/pusat/antrean` | admin_pusat | `antrean-admin` (B) | antrean tahap Pusat semua modul + filter |
| `/pusat/surat` | admin_pusat | `surat` (A) | daftar semua surat + filter (status, jenis, tanggal, cari) |
| `/pusat/pengaduan` | admin_pusat | `pengaduan` (B) | daftar semua pengaduan + filter |
| `/pusat/bansos`, `/pusat/bansos/:programId` | admin_pusat | `bansos` (A) | kelola program (buat/ubah/buka/tutup) + daftar pendaftar per program |
| `/pusat/aset` | admin_pusat | `aset` (B) | kelola katalog aset + daftar semua peminjaman + aksi siklus |
| `/pusat/riwayat` | admin_pusat | `antrean-admin` (B) | **P2 opsional**: aktivitas terbaru (audit trail) |

Catatan:
- Detail/aksi admin memakai satu rute per modul (`/admin/:modul/:id`) untuk RT, RW, dan Pusat. `/pusat/<modul>` adalah halaman daftar/kelola; tautan detail mengarah ke `/admin/<modul>/:id`.
- `/admin/riwayat`, `/pusat/riwayat`, `/app/profil` berstatus P2; jangan dikerjakan sebelum gate 5 atau bila waktu mepet.
- Rute tak dikenal → halaman 404 + tautan ke beranda peran (Track B).

## 5. Tipe domain & aturan bersama (`src/types/domain.ts`, Track B; dibekukan)

```ts
export type UserRole = 'warga' | 'admin_rt' | 'admin_rw' | 'admin_pusat';
export type JenisLayanan = 'surat' | 'pengaduan' | 'bansos' | 'aset';
export type Tahap = 'rt' | 'rw' | 'pusat';

export type StatusDasar = 'menunggu_rt' | 'menunggu_rw' | 'menunggu_pusat' | 'revisi' | 'ditolak' | 'dibatalkan';
export type StatusSurat = StatusDasar | 'disetujui';
export type StatusPengaduan = StatusDasar | 'selesai';
export type StatusBansos = StatusDasar | 'disetujui' | 'tersalurkan';
export type StatusAset = StatusDasar | 'disetujui' | 'dipinjam' | 'dikembalikan';
export type StatusLayanan = StatusSurat | StatusPengaduan | StatusBansos | StatusAset;

export type SuratKode = 'SKD' | 'SKTM' | 'SKU' | 'SPN' | 'SKL' | 'SKCK';
export type PengaduanKategori = 'Infrastruktur' | 'Kebersihan & Lingkungan' | 'Pelayanan Publik' | 'Keamanan & Ketertiban' | 'Sosial & Kesejahteraan' | 'Lainnya';
export type BansosKategori = 'Sembako' | 'Pendidikan' | 'Kesehatan' | 'Bencana/Darurat' | 'Lainnya';
export type AsetKategori = 'Tenda & Perlengkapan Acara' | 'Furnitur' | 'Elektronik & Sound System' | 'Alat Masak' | 'Alat Olahraga' | 'Lainnya';
export type AsetKondisi = 'Baik' | 'Rusak ringan' | 'Rusak berat';

export type AksiAdmin = 'setujui' | 'minta_revisi' | 'tolak';
export type AksiAdminRpc = AksiAdmin;
export type JenisPengajuan = 'surat' | 'pengaduan' | 'bansos' | 'aset';
export type SlaLevel = 'tepat' | 'mendekati' | 'terlambat' | 'tidak_aktif';
```

Bentuk baris tabel (kolom persis; tambahan embed opsional):

```ts
export interface Rw { id: string; kode: string; nama: string }
export interface Rt { id: string; rw_id: string; kode: string; nama: string }

export interface Profile {
  id: string; nama_lengkap: string; nik: string; alamat: string;
  rt_id: string | null; rw_id: string | null; role: UserRole; no_hp: string | null; created_at: string;
  rt?: Pick<Rt, 'kode' | 'nama'> | null; rw?: Pick<Rw, 'kode' | 'nama'> | null;
}

export interface JenisSurat {
  kode: SuratKode; nama: string; deskripsi: string; field_schema: unknown; persyaratan: string[];
}
// field_schema tiap jenis diisi A (bebas bentuknya; hanya dipakai fitur surat Track A)

export interface SuratPengajuan {
  id: string; kode_resi: string; warga_id: string; jenis_surat_kode: SuratKode;
  status: StatusSurat; return_stage: Tahap | null; data: Record<string, unknown>;
  stage_entered_at: string; submitted_at: string;
  nomor_surat: string | null; kode_verifikasi: string | null; tanggal_terbit: string | null;
  created_at: string; updated_at: string;
}
export interface Pengaduan {
  id: string; kode_resi: string; warga_id: string; kategori: PengaduanKategori;
  judul: string; deskripsi: string; patokan_lokasi: string | null; foto_path: string | null;
  status: StatusPengaduan; return_stage: Tahap | null; stage_entered_at: string; submitted_at: string;
  created_at: string; updated_at: string;
}
export interface BansosProgram {
  id: string; nama: string; kategori: BansosKategori; deskripsi: string; syarat: string[];
  kuota: number; periode_mulai: string; periode_selesai: string; dibuka: boolean;
  created_by: string | null; created_at: string; updated_at: string;
}
export interface BansosPendaftaran {
  id: string; kode_resi: string; program_id: string; warga_id: string;
  alasan: string; penghasilan: number; tanggungan: number; kondisi_khusus: string | null;
  status: StatusBansos; return_stage: Tahap | null; stage_entered_at: string; submitted_at: string;
  tanggal_penyaluran: string | null; catatan_penyaluran: string | null;
  created_at: string; updated_at: string;
}
export interface Aset {
  id: string; nama: string; kategori: AsetKategori; deskripsi: string;
  stok_total: number; kondisi: AsetKondisi; aktif: boolean; created_at: string; updated_at: string;
}
export interface PeminjamanAset {
  id: string; kode_resi: string; aset_id: string; warga_id: string;
  jumlah: number; tanggal_mulai: string; tanggal_selesai: string; keperluan: string;
  status: StatusAset; return_stage: Tahap | null; stage_entered_at: string; submitted_at: string;
  tanggal_ambil: string | null; tanggal_kembali: string | null; catatan_kondisi_kembali: string | null;
  created_at: string; updated_at: string;
}
export interface AuditLog {
  id: number; jenis_layanan: JenisLayanan; pengajuan_id: string;
  actor_id: string | null; actor_peran: string; actor_nama: string | null;
  aksi: string; tahap: Tahap | null; catatan: string | null; created_at: string;
}
export interface KetersediaanAset {
  stok_total: number; terpakai: number; tersedia: number; aktif: boolean;
}
```

- Label status: `menunggu_rt` "Menunggu Verifikasi RT"; `menunggu_rw` "Menunggu Verifikasi RW"; `menunggu_pusat` "Menunggu Keputusan Admin Pusat"; `revisi` "Perlu Revisi Warga"; `ditolak` "Ditolak"; `dibatalkan` "Dibatalkan"; `disetujui` "Disetujui" (khusus `jenis='surat'` → "Surat Terbit"); `selesai` "Selesai"; `tersalurkan` "Tersalurkan"; `dipinjam` "Dipinjam"; `dikembalikan` "Dikembalikan".
- Tahap aktif: `menunggu_rt`→`rt`, `menunggu_rw`→`rw`, `menunggu_pusat`→`pusat`. Peran tahap: `rt`→`admin_rt`, `rw`→`admin_rw`, `pusat`→`admin_pusat`.
- SLA jam kalender: `rt=24`, `rw=24`, `pusat=48`. `persen = elapsed / durasi * 100`; `tepat` ≤75; `mendekati` >75 dan ≤100; `terlambat` >100. Hanya berjalan saat `menunggu_*`.
- Kode aksi audit baku: `diajukan`, `disetujui_rt`, `disetujui_rw`, `disetujui_pusat`, `minta_revisi`, `revisi_dikirim`, `ditolak`, `dibatalkan`, `surat_terbit`, `penyaluran_dicatat`, `ditandai_dipinjam`, `dikembalikan`. `tahap` terisi untuk aksi admin (`rt`/`rw`/`pusat`); `null` untuk aksi warga/sistem. Label UI: `diajukan` "Pengajuan dikirim", `disetujui_rt` "Disetujui Admin RT", `disetujui_rw` "Disetujui Admin RW", `disetujui_pusat` "Disetujui Admin Pusat", `minta_revisi` "Diminta revisi", `revisi_dikirim` "Revisi dikirim warga", `ditolak` "Ditolak", `dibatalkan` "Dibatalkan warga", `surat_terbit` "Surat diterbitkan", `penyaluran_dicatat` "Penyaluran dicatat", `ditandai_dipinjam` "Aset ditandai dipinjam", `dikembalikan` "Aset dikembalikan".
- Timestamp `audit_log.created_at` untuk aksi berurutan harus naik (minimal tidak mundur dari event sebelumnya) agar linimasa & respons time konsisten.

## 6. Akses data, RLS & Storage

- **Baca**: `supabase.from('<tabel>').select(...)`; RLS yang membatasi. Contoh embed pemohon:
  `select('*, pemohon:profiles!warga_id(nama_lengkap, nik, alamat, no_hp, rt(kode, nama), rw(kode, nama))')`
  (relasi FK: `warga_id → profiles.id`; `profiles.rt_id → rt.id`; `profiles.rw_id → rw.id`; `profile.rt_id` boleh null untuk admin_rw/admin_pusat, `rw_id` boleh null untuk admin_pusat).
- Embed program/aset: `bansos_program(*)` / `aset(*)`; embed audit: `audit_log(*)` boleh terpisah.
- **Tulis**: hanya RPC (bagian 7). Tidak ada `.insert/.update/.delete` ke tabel domain dari frontend. Dikecualikan: upload/hapus objek Storage oleh B (pengaduan), dan `scripts/**` (service role).
- **Storage foto pengaduan**: bucket privat `pengaduan-foto`; path `{auth.uid()}/{uuid}.{ext}`; JPG/PNG/WebP ≤ 2 MB divalidasi klien + kebijakan bucket. Alur: upload → dapat `path` → kirim `foto_path` ke `ajukan_pengaduan`/`kirim_revisi`. Jika RPC gagal, hapus objek (best effort). Tampilan: `supabase.storage.from('pengaduan-foto').createSignedUrl(path, 300)`; hanya pemilik & admin berwenang (policy SELECT Storage memeriksa kepemilikan/`pengaduan.foto_path`). Anon tidak bisa baca.
- **RLS wajib**: deny-by-default semua tabel domain; SELECT sesuai matriks PRD §4.4; tidak ada policy INSERT/UPDATE/DELETE untuk `authenticated` pada tabel pengajuan/audit (kecuali `profiles` UPDATE kolom kontak milik sendiri bila diaktifkan); anon hanya RPC publik. Helper `auth_role()`, `auth_rt_id()`, `auth_rw_id()` (SECURITY DEFINER, STABLE, `search_path` dikunci).

## 7. RPC (nama & parameter persis; semua mengembalikan `jsonb`)

Pemanggilan: `const { data, error } = await supabase.rpc('nama_fungsi', { p_...: ... })`.

### 7.1 Pengajuan (warga)

| RPC | Parameter | Sukses | Catatan |
| --- | --- | --- | --- |
| `ajukan_surat` | `p_jenis_kode text`, `p_data jsonb` | `{ id, kode_resi, status }` | status `menunggu_rt`; validasi field per jenis + `konfirmasi_persyaratan: true` |
| `ajukan_pengaduan` | `p_data jsonb` | `{ id, kode_resi, status }` | payload `{kategori, judul, deskripsi, patokan_lokasi?, foto_path?}` |
| `daftar_bansos` | `p_program_id uuid`, `p_data jsonb` | `{ id, kode_resi, status }` | payload `{alasan, penghasilan, tanggungan, kondisi_khusus?}`; cek buka+periode+belum daftar |
| `ajukan_peminjaman` | `p_aset_id uuid`, `p_data jsonb` | `{ id, kode_resi, status }` | payload `{jumlah, tanggal_mulai, tanggal_selesai, keperluan}`; cek aset aktif, stok, ketersediaan rentang |
| `kirim_revisi` | `p_jenis text`, `p_id uuid`, `p_data jsonb` | `{ id, status }` | `p_jenis ∈ surat\|pengaduan\|bansos\|aset`; hanya pemilik & status `revisi`; status → `menunggu_{return_stage}`, `stage_entered_at=now()`; validasi payload seperti pengajuan. Pengaduan: `foto_path` tidak dikirim = pertahankan; `null` = hapus; string = ganti |
| `batalkan_pengajuan` | `p_jenis text`, `p_id uuid` | `{ id, status: 'dibatalkan' }` | hanya pemilik & status belum final (`menunggu_*`/`revisi`) |

Payload surat (`p_data`) memuat semua field wajib jenis + `konfirmasi_persyaratan: true`; bentuk & kunci field ditentukan Track A di `jenis_surat.field_schema` dan dipakai konsisten di form/detail/revisi/seed. Field wajib per jenis: lihat PRD §2.5 tabel.

Kode resi: `LDS-{SRT|ADU|BNS|ASET}-{YYMM}-{6 alfanumerik kapital}`; YYMM dari tanggal WIB; alfabet tanpa karakter ambigu (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`). Unik.

### 7.2 Aksi admin & siklus lanjutan

| RPC | Parameter | Sukses | Aturan inti |
| --- | --- | --- | --- |
| `aksi_surat` | `p_id uuid`, `p_aksi text`, `p_catatan text default null` | `{ id, status }` | `p_aksi ∈ setujui\|minta_revisi\|tolak`. RT/RW/Pusat sesuai tahap + wilayah. Pusat+setujui: status `disetujui`, buat `nomor_surat` (`DS-SM/{KODE}/{YEAR}/{0001}`), `kode_verifikasi` (`VRF-XXXX-XXXX`), `tanggal_terbit` (WIB), audit `surat_terbit` (tahap `pusat`) |
| `aksi_pengaduan` | idem | `{ id, status }` | **catatan wajib 10–500 untuk SEMUA aksi** (setujui, minta_revisi, tolak). Pusat+setujui → `selesai` (audit `disetujui_pusat`) |
| `aksi_bansos` | idem | `{ id, status }` | Pusat+setujui → `disetujui` + cek kuota atomik (`disetujui`+`tersalurkan` < `kuota`, jika penuh `KUOTA_PENUH`). RT/RW setujui → `disetujui_rt`/`disetujui_rw` |
| `aksi_peminjaman` | idem | `{ id, status }` | Pusat+setujui → `disetujui` + hitung ulang ketersediaan rentang tanggal secara atomik (`STOK_TIDAK_CUKUP` bila kurang). RT/RW setujui → tahap berikutnya |
| `kelola_program_bansos` | `p_mode text`, `p_id uuid default null`, `p_data jsonb default '{}'` | `{ id }` | mode `buat` (p_id null), `ubah` (ditolak `PROGRAM_TERKUNCI` bila sudah ada pendaftaran), `buka`, `tutup`. `p_data` buat/ubah: `{nama, kategori, deskripsi, syarat: string[], kuota, periode_mulai, periode_selesai}` |
| `catat_penyaluran_bansos` | `p_id uuid`, `p_tanggal date`, `p_catatan text default null` | `{ id, status: 'tersalurkan' }` | hanya dari `disetujui`; `p_tanggal` wajib, ≤ hari ini WIB (`TANGGAL_TIDAK_VALID`); set `tanggal_penyaluran`, `catatan_penyaluran`; audit `penyaluran_dicatat` |
| `kelola_aset` | `p_mode text`, `p_id uuid default null`, `p_data jsonb default '{}'` | `{ id }` | mode `buat`, `ubah`, `nonaktif`, `aktifkan`; `p_data` buat/ubah: `{nama, kategori, deskripsi, stok_total, kondisi}`; tanpa DELETE |
| `tandai_dipinjam` | `p_id uuid` | `{ id, status: 'dipinjam' }` | hanya dari `disetujui`; set `tanggal_ambil` = hari ini WIB; audit `ditandai_dipinjam` |
| `tandai_dikembalikan` | `p_id uuid`, `p_catatan text` | `{ id, status: 'dikembalikan' }` | hanya dari `dipinjam`; catatan wajib 5–500; set `tanggal_kembali` = hari ini WIB, `catatan_kondisi_kembali`; audit `dikembalikan` |

Aturan aksi admin umum:
- Hanya peran yang sesuai tahap saat ini: `menunggu_rt`→`admin_rt` (RT pemohon), `menunggu_rw`→`admin_rw` (RW pemohon), `menunggu_pusat`→`admin_pusat`. Selain itu `AKSES_DITOLAK`/`TRANSISI_TIDAK_VALID`.
- `setujui`: catatan opsional (kecuali pengaduan wajib); status lanjut `menunggu_rw` / `menunggu_pusat` / final modul. `minta_revisi`: catatan wajib 10–500; status `revisi`, `return_stage = tahap peminta`; audit `minta_revisi`. `tolak`: catatan wajib 10–500; status `ditolak`; audit `ditolak`.
- Aksi admin pada status `disetujui`/`tersalurkan`/`dipinjam`/`dikembalikan`/`selesai`/`ditolak`/`dibatalkan` → `TRANSISI_TIDAK_VALID`.
- Audit ditulis dalam transaksi yang sama; `actor_nama` snapshot `profiles.nama_lengkap`; `actor_id = auth.uid()`; aksi warga `actor_peran='warga'`.
- Semua RPC mengunci baris (`SELECT ... FOR UPDATE`) sebelum validasi status/kuota/stok.

### 7.3 RPC publik & statistik

| RPC | Pemanggil | Return |
| --- | --- | --- |
| `verifikasi_surat(p_kode text)` | anon, authenticated | `{ ditemukan: true, jenis_kode, jenis_nama, nomor_surat, tanggal_terbit, desa, nama_disamarkan }` atau `{ ditemukan: false }`. Cocokkan `upper(trim(kode)) = kode_verifikasi` dan status `disetujui`; `nama_disamarkan` mis. `B*** S******`; tanpa NIK/alamat |
| `lacak_pengajuan(p_kode text)` | anon, authenticated | `{ ditemukan: true, jenis_layanan, kode_resi, status, linimasa: [{ tahap: Tahap\|null, aksi: string, waktu: string }] }` atau `{ ditemukan: false }`. `linimasa` urut naik, tanpa pelaku/catatan |
| `statistik_publik()` | anon, authenticated | lihat bawah |
| `statistik_wilayah()` | admin_rt, admin_rw (admin_pusat boleh, lingkup desa) | lihat bawah |
| `statistik_dasbor()` | admin_pusat | lihat bawah |
| `layanan_publik()` | anon, authenticated | `{ desa: { nama: "Desa Sumbermakmur", kecamatan: "Sukamaju", kabupaten: "Cendana", penandatangan: string }, sla: { rt: 24, rw: 24, pusat: 48 }, jenis_surat: [{ kode, nama, deskripsi, persyaratan: string[] }], layanan: [{ kode: JenisLayanan, nama, deskripsi }] }` |
| `program_bansos_publik()` | anon, authenticated | array `{ id, nama, kategori, deskripsi, syarat: string[], kuota, terisi, sisa, periode_mulai, periode_selesai, dibuka }` (semua program; `terisi` = jumlah `disetujui`+`tersalurkan`) |
| `aset_publik()` | anon, authenticated | array `{ id, nama, kategori, deskripsi, stok_total, kondisi, aktif }` hanya `aktif=true`, urut kategori,nama |
| `ketersediaan_aset(p_aset_id uuid, p_tanggal_mulai date, p_tanggal_selesai date)` | authenticated | `{ stok_total, terpakai, tersedia, aktif }` untuk rentang tanggal tsb; `terpakai` = total `jumlah` peminjaman `disetujui`+`dipinjam` yang beririsan (`tanggal_mulai <= p_tanggal_selesai AND tanggal_selesai >= p_tanggal_mulai`); `tersedia = greatest(stok_total - terpakai, 0)`; `TANGGAL_TIDAK_VALID` bila selesai < mulai; `DATA_TIDAK_DITEMUKAN` bila aset tidak ada |

Definisi angka statistik (PRD §2.10, §4.7):
- `final_sukses`: surat `disetujui`; pengaduan `selesai`; bansos `disetujui`+`tersalurkan`; aset `disetujui`+`dipinjam`+`dikembalikan`.
- `rata_rata_jam` = rata-rata `(keputusan_akhir_at − submitted_at)` dalam jam untuk status final sukses atau `ditolak`; `keputusan_akhir_at` = waktu pertama kali mencapai `disetujui`/`selesai` atau `ditolak` (bukan waktu `tersalurkan`/`dipinjam`/`dikembalikan`); `dibatalkan` & berjalan dikecualikan; `null` bila tak ada data.
- `tingkat_persetujuan` = `final_sukses / (final_sukses + ditolak) * 100` (angka 0–100, null bila penyebut 0).

`statistik_publik()`:
```json
{
  "per_modul": {
    "surat": {"total": 0, "final_sukses": 0},
    "pengaduan": {"total": 0, "final_sukses": 0},
    "bansos": {"total": 0, "final_sukses": 0},
    "aset": {"total": 0, "final_sukses": 0}
  },
  "total": 0,
  "rata_rata_jam": null,
  "tingkat_persetujuan": null,
  "pengaduan_per_kategori": [{"kategori": "Infrastruktur", "total": 0, "selesai": 0}]
}
```

`statistik_wilayah()`:
```json
{
  "lingkup": {"tipe": "rt", "kode": "RT 001", "nama": "RT 001 / RW 01"},
  "menunggu": {"surat": 0, "pengaduan": 0, "bansos": 0, "aset": 0, "total": 0},
  "mendekati_tenggat": 0,
  "terlambat": 0,
  "selesai_30_hari": 0
}
```
`menunggu` = pengajuan dalam lingkup yang statusnya tahap peran pemanggil (RT: `menunggu_rt`, RW: `menunggu_rw`; pusat: `menunggu_pusat`). `mendekati_tenggat`/`terlambat` = item `menunggu` yang persentase SLA-nya >75–100 / >100. `selesai_30_hari` = pengajuan lingkup yang mencapai final sukses dalam 30 hari terakhir.

`statistik_dasbor()`:
```json
{
  "kpi": {
    "per_modul": {
      "surat": {"total": 0, "menunggu_pusat": 0, "terlambat": 0, "selesai": 0},
      "pengaduan": {"total": 0, "menunggu_pusat": 0, "terlambat": 0, "selesai": 0},
      "bansos": {"total": 0, "menunggu_pusat": 0, "terlambat": 0, "selesai": 0},
      "aset": {"total": 0, "menunggu_pusat": 0, "terlambat": 0, "selesai": 0}
    },
    "total": 0, "menunggu_pusat": 0, "terlambat_aktif": 0, "selesai": 0,
    "rata_rata_jam": null, "tingkat_persetujuan": null
  },
  "beban_kerja": [
    {"tipe": "rt", "kode": "RT 001", "nama": "RT 001", "rw_kode": "RW 01", "total": 0, "menunggu": 0, "rata_rata_respons_jam": null}
  ],
  "tren_30_hari": [{"tanggal": "2026-12-01", "jumlah": 0}],
  "distribusi_status": [{"layanan": "surat", "status": "menunggu_rt", "jumlah": 0}],
  "terlambat_aktif": [
    {"jenis_layanan": "surat", "id": "uuid", "kode_resi": "LDS-SRT-...", "status": "menunggu_rw", "tahap": "rw", "stage_entered_at": "iso", "nama_pemohon": "Budi Santoso", "rt_kode": "RT 001", "rw_kode": "RW 01"}
  ],
  "aktivitas_terbaru": [
    {"id": 1, "jenis_layanan": "surat", "pengajuan_id": "uuid", "kode_resi": "LDS-SRT-...", "aksi": "diajukan", "tahap": null, "actor_nama": "Budi Santoso", "waktu": "iso"}
  ]
}
```
- `kpi.selesai` = jumlah pengajuan final sukses saat ini (semua modul). `kpi.terlambat_aktif` = item aktif yang SLA-nya >100% (tahap saat ini).
- `beban_kerja`: 4 RT + 2 RW (semua wilayah), `total` = jumlah pengajuan wilayah itu (semua modul), `menunggu` = yang sedang menunggu tahap wilayah itu, `rata_rata_respons_jam` = rata-rata durasi respons admin wilayah itu untuk aksi admin yang sudah selesai (dari event sebelumnya/awal tahap sampai waktu aksi; null bila belum ada). Urut `tipe` (rt lalu rw), `kode`.
- `tren_30_hari`: 30 tanggal terakhir termasuk hari ini (WIB), urut naik, `YYYY-MM-DD`, termasuk hari berjumlah 0; `jumlah` = pengajuan dibuat pada tanggal itu (semua modul).
- `distribusi_status`: hanya kombinasi `layanan`×`status` dengan `jumlah > 0`.
- `terlambat_aktif`: maks 20, urut paling lama terlambat.
- `aktivitas_terbaru`: 10 audit_log terbaru, urut turun.

### 7.4 Format error

RPC melempar `RAISE EXCEPTION 'KODE|Pesan berbahasa Indonesia'` (pesan spesifik, mis. `KUOTA_PENUH|Kuota program sudah terpenuhi`). Kode baku:
`AUTH_WAJIB`, `AKSES_DITOLAK`, `DATA_TIDAK_DITEMUKAN`, `TRANSISI_TIDAK_VALID`, `CATATAN_WAJIB`, `INPUT_TIDAK_VALID`, `KUOTA_PENUH`, `STOK_TIDAK_CUKUP`, `PENDAFTARAN_DITUTUP`, `SUDAH_MENDAFTAR`, `PROGRAM_TERKUNCI`, `TANGGAL_TIDAK_VALID`.
Frontend menampilkan bagian setelah `|` apa adanya; `extractErrorMessage` menangani error jaringan/auth umum.

## 8. Export shared (dibuat Track B; Track A mengimpor, tidak mengedit)

Alias `@` → `src`.

### 8.1 `@/lib/*`

- `@/lib/supabase`: `export const supabase: SupabaseClient` (URL+anon key dari env; tanpa generic Database).
- `@/lib/query`: `export const queryClient: QueryClient`.
- `@/lib/auth`: `AuthProvider`, `useAuth(): { session: Session | null; profile: Profile | null; loading: boolean; signIn(email: string, password: string): Promise<void>; signOut(): Promise<void>; refreshProfile(): Promise<void> }`. Setelah login, profil diambil dari `profiles` dengan embed `rt(kode,nama), rw(kode,nama)`.
- `@/lib/errors`:
  - `extractErrorMessage(error: unknown): string` — ambil teks setelah `|` bila ada; petakan error umum (kredensial salah, jaringan) ke bahasa Indonesia; fallback "Terjadi kesalahan. Silakan coba lagi."
  - `extractErrorCode(error: unknown): string | null`
- `@/lib/format`: `formatTanggal(isoOrDate)`, `formatTanggalJam(iso)`, `formatJam(jam: number | null)` (null → "—"), `formatPersen(n: number | null)` (1 desimal, null → "—"), `formatRupiah(n)`, `formatAngka(n)`, `maskNama(nama)`, `todayWIB(): string` (`YYYY-MM-DD`).
- `@/lib/status`:
  - `STATUS_LABEL: Record<StatusLayanan, string>`, `statusLabel(status, jenis?)`, `statusTone(status): 'green'|'amber'|'red'|'blue'|'neutral'`
  - `tahapDariStatus(status): Tahap | null`, `peranUntukTahap(tahap): UserRole`, `homePathUntukRole(role): '/app' | '/admin' | '/pusat'`
  - `aksiAdminUntuk(role: UserRole, status: StatusLayanan): AksiAdmin[]` (kosong bila peran bukan tahap status saat ini)
  - `bisaRevisiWarga(status)`, `bisaBatalWarga(status)`, `finalSukses(jenis: JenisLayanan, status: StatusLayanan): boolean`
  - `AKSI_LABEL: Record<string, string>`, `TAHAP_LABEL: Record<Tahap, string>` (`rt`→"RT", `rw`→"RW", `pusat`→"Admin Pusat")
- `@/lib/sla`: `SLA_JAM: Record<Tahap, number>`, `SLA_LABEL: Record<SlaLevel, string>` (tepat "Tepat waktu", mendekati "Mendekati tenggat", terlambat "Terlambat", tidak_aktif "—"), `slaIndicator(status, stageEnteredAt, now?)` → `{ level: SlaLevel; persen: number | null; tenggat: string | null }`, `slaLevelTahap(tahap, mulaiIso, selesaiIso): SlaLevel`.

### 8.2 `@/app/guards` & router

- `withShell(allow: UserRole[], element: React.ReactNode): React.ReactElement` — bungkus `RequireAuth` + `RoleShell` (sidebar/drawer + header peran/wilayah + skip link). Tanpa sesi → redirect `/masuk`; peran salah → redirect `homePathUntukRole(role)`.
- `withPublic(element: React.ReactNode): React.ReactElement` — bungkus `PublicLayout` (header publik, CTA Masuk/Dasbor, footer + disclaimer simulasi).
- `src/app/router.tsx` memuat otomatis semua `src/features/*/routes.tsx` (eager) + catch-all 404. `src/app/navigation.ts` memuat menu lengkap per peran sesuai CONTRACT §4 (semua modul sudah tercantum sejak B3).

### 8.3 `@/components/ui` (barrel `index.ts`)

`Button` (`variant?: 'primary'|'secondary'|'outline'|'ghost'|'danger'`, `size?: 'sm'|'md'|'lg'`, `loading?`), `Field` (`label, htmlFor?, error?, hint?, required?, children`), `Input` (`invalid?`), `Textarea` (`invalid?`), `Select` (`options: {value,label}[]`, `placeholder?`, `invalid?`), `Checkbox` (`label: ReactNode`, `error?`), `Card`, `Badge` (`tone?: 'neutral'|'green'|'amber'|'red'|'blue'`), `Alert` (`tone?: 'info'|'success'|'warning'|'error'`, `title?`), `Skeleton`, `Dialog` (`open, onOpenChange, title, description?, children?, footer?`), `ConfirmDialog` (`open, onOpenChange, title, description?, confirmLabel?, cancelLabel?, onConfirm, loading?, variant?: 'primary'|'danger'`). Semua meneruskan atribut HTML standar & `className`. Toast: `import { toast } from 'sonner'` (`toast.success`, `toast.error`); `<Toaster />` dipasang Track B di App.

### 8.4 `@/components/workflow` (barrel `index.ts`)

- `StatusBadge({ status, jenis? }: { status: StatusLayanan; jenis?: JenisLayanan })` — label + ikon/warna, `jenis='surat'` & `disetujui` → "Surat Terbit".
- `SlaBadge({ status, stageEnteredAt }: { status: StatusLayanan; stageEnteredAt: string })` — ikon + teks; `null` bila status bukan `menunggu_*`.
- `Timeline({ items, showActor = true, showNotes = true }: { items: TimelineItem[]; showActor?: boolean; showNotes?: boolean })` dengan
  `TimelineItem = { key?: string | number; waktu: string; aksi: string; tahap?: Tahap | null; aktor?: string | null; actorPeran?: string | null; catatan?: string | null; sla?: SlaLevel }`.
  Menerjemahkan `aksi` via `AKSI_LABEL`, tampil WIB, catatan & aktor bila flag true (publik: `showActor={false} showNotes={false}`). Render urut sesuai array.
- `ApprovalPanel({ jenis, id, status, onSuccess?, className? }: { jenis: JenisLayanan; id: string; status: StatusLayanan; onSuccess?: () => void; className?: string })` — tombol "Setujui", "Minta Revisi", "Tolak" hanya bila `aksiAdminUntuk(role, status)` tidak kosong; dialog catatan (pengaduan: setujui wajib catatan ≥10; revisi/tolak wajib 10–500 untuk semua modul); konfirmasi untuk aksi final/tolak; memanggil RPC sesuai peta `{ surat: 'aksi_surat', pengaduan: 'aksi_pengaduan', bansos: 'aksi_bansos', aset: 'aksi_peminjaman' }` dengan `{ p_id: id, p_aksi, p_catatan }` (**perhatikan: `aset` → `aksi_peminjaman`**); sukses → toast, `queryClient.invalidateQueries()`, `onSuccess?.()`; gagal → pesan via `extractErrorMessage`. Harus aksesibel keyboard & Esc.
- `PageHeader({ title, description?, backTo?, actions? })`, `EmptyState({ title, description?, action?, icon? })`, `ErrorState({ title?, message?, onRetry? })`, `StatCard({ label, value, hint?, icon?, tone? })`.
- Komponen lain (mis. `Tabs`, `RequestCard`, `FileUpload`) boleh ditambah B; A tidak wajib memakainya. Boleh ada komponen tambahan selama export wajib di atas tidak berubah.

### 8.5 `@/types/domain`

Berisi seluruh tipe bagian 5. Jangan hapus/rename field. Boleh menambah tipe turunan baru (mis. tipe baris publik) selama tidak mengubah yang ada.

## 9. Dependency & script (`package.json`, milik Track B)

Dependency minimum yang harus terpasang sejak B1/B2 (agar kode Track A bisa build):
- runtime: `react`, `react-dom`, `react-router-dom`, `@supabase/supabase-js`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `lucide-react`, `recharts`, `qrcode`, `sonner`, `clsx`, `tailwind-merge`, `@fontsource-variable/plus-jakarta-sans`, primitif aksesibel yang dipilih B (mis. `@radix-ui/react-dialog`, `@radix-ui/react-checkbox`) — bebas.
- dev: `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss` + plugin/postcss, `eslint` + plugin react/ts, `prettier`, `vitest`, `@testing-library/react`, `jsdom`, `tsx`, `dotenv`, `supabase` (CLI), `@types/react`, `@types/react-dom`, `@types/qrcode`, `@types/node`.

Script npm minimum:
- `dev`, `build` (typecheck + vite build), `preview`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run --passWithNoTests`), `format`
- `seed`: `tsx scripts/seed.ts`
- `test:rls`: `tsx scripts/test-rls.ts`
- `db:push`: `supabase db push`
- `db:types`: `supabase gen types typescript --linked > src/types/database.types.ts` (opsional, dipakai A)

## 10. Alur QA & non-goal teknis

- Semua akses anon hanya lewat RPC publik (bagian 7.3). Tidak ada policy `USING (true)` pada tabel dasar.
- `audit_log` tanpa policy INSERT/UPDATE/DELETE untuk `authenticated`/`anon`; hanya ditulis fungsi definer.
- Non-goal v1: registrasi publik, login sosial, notifikasi email/WA, unggah dokumen surat, hapus permanen aset/program, daftar tunggu bansos, TTE, multi-desa. Lihat PRD §2.14.
- `docs/CONTRACT.md` perubahan breaking harus disepakati kedua orang; perubahan aditif dicatat di file status dan PR.

## 11. Ketergantungan antar-track (ringkas)

- A1/A2 (DB, RPC) membutuhkan B1 untuk `package.json` (`tsx`, `dotenv`, `@supabase/supabase-js`, `supabase`) dan `.env.example`. Jalankan `npm install` setelah B1 merge.
- A3/A4/A5 membutuhkan B2 (UI + workflow + lib) dan B3 (`withShell`, `withPublic`, router, `useAuth`) sudah merge.
- B4 (pengaduan) & B5 (aset) membutuhkan A1 (tabel+RLS+seed) & A2 (RPC) sudah merge.
- B6 (publik + antrean) membutuhkan A2 (RPC publik & statistik) dan A5 (`/pusat` untuk landing Pusat).
- Bila dependency belum merge, kerjakan bagian yang tidak bergantung dulu; jangan menyalin sementara komponen shared ke folder fitur.
