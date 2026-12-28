# LADESA — Layanan Administrasi Desa Terpadu

> **IT Competition 2026 — Cabang Web Development**  
> HIMATIF, Politeknik Negeri Indramayu

**Tema:** Empowering Innovation Through Technology<br>
**Subtema:** 5 — Pelayanan Publik<br>
**Tim:** Smoke Beef Jalapeno<br>
**Ketua tim:** Muhammad Ziqri Farezal<br>
**Anggota:** Naufal Muttaqin, Muh. Raihan Huda Negara<br>
**Perguruan Tinggi:** Institut Teknologi PLN

---

## 1. Pendahuluan: Latar Belakang dan Identifikasi Masalah

Pelayanan administrasi desa masih sering bergantung pada proses manual: warga datang ke kantor, mengisi formulir kertas, lalu menunggu tanpa kepastian status. Petugas juga kesulitan melacak pengajuan yang berpindah dari RT ke RW hingga ke tingkat pusat, serta merekap laporan secara akuntabel.

**LADESA (Layanan Administrasi Desa Terpadu)** adalah portal layanan administrasi untuk **Desa Sumbermakmur**, sebuah desa simulasi. Aplikasi mendigitalisasi pengajuan layanan warga, persetujuan berjenjang RT → RW → Pusat, pemantauan status dan SLA, verifikasi surat publik, serta pengelolaan bantuan sosial dan peminjaman aset. Seluruh nama, akun, dan data yang digunakan bersifat fiktif.

## 2. Tema dan Subtema Perlombaan

**Tema:** Empowering Innovation Through Technology.

**Subtema 5 — Pelayanan Publik.** LADESA menghadirkan layanan administrasi desa yang transparan, akuntabel, dan mudah diakses warga melalui satu portal terpadu.

## 3. Solusi dan Nilai Inovasi

| Masalah | Solusi LADESA |
| --- | --- |
| Status pengajuan tidak jelas | Linimasa pengajuan, kode resi, dan catatan petugas pada setiap tahap. |
| Persetujuan berjenjang tidak tercatat | Alur persetujuan RT → RW → Pusat dengan aturan peran dan wilayah. |
| Surat rawan dipalsukan | Nomor surat otomatis, QR verifikasi, kode verifikasi publik, dan cetak A4. |
| Data warga tersebar | Basis data terpusat dengan Row Level Security (RLS) per peran dan wilayah. |
| Keterlambatan layanan tidak terpantau | Perhitungan SLA, antrean kerja, dan dasbor agregat Admin Pusat. |

Nilai inovasi utama: satu sistem terjadi yang memisahkan kewenangan tiap peran, membatasi akses data secara ketat di level database, serta menyediakan kanal publik tanpa data pribadi untuk melacak pengajuan dan memverifikasi surat.

## 4. Target Pengguna dan Fitur Utama

### Target Pengguna

| Peran | Kebutuhan |
| --- | --- |
| Warga | Mengajukan surat, pengaduan, bansos, dan peminjaman aset serta memantau status. |
| Admin RT | Memeriksa pengajuan warga di wilayah RT-nya. |
| Admin RW | Memeriksa pengajuan yang telah disetujui RT di wilayah RW-nya. |
| Admin Pusat | Memberi keputusan akhir, mengelola bansos/aset, dan memantau operasional desa. |
| Publik (tanpa login) | Melacak resi dan memverifikasi surat tanpa mengakses data pribadi. |

### Fitur Utama

| Fitur | Peran | Ringkasan |
| --- | --- | --- |
| Permohonan surat | Warga, Admin RT/RW/Pusat | Enam jenis surat, persetujuan berjenjang, nomor surat, QR verifikasi, dan cetak A4. |
| Pengaduan warga | Warga, Admin RT/RW/Pusat | Pengaduan dengan foto opsional, tanggapan pada setiap aksi, dan linimasa. |
| Bantuan sosial | Warga, Admin RT/RW/Pusat | Informasi program, pendaftaran, pemeriksaan kuota, dan pencatatan penyaluran. |
| Peminjaman aset | Warga, Admin RT/RW/Pusat | Katalog, pemeriksaan ketersediaan, persetujuan, dan siklus pinjam-kembali. |
| Portal dan dasbor | Publik, Admin wilayah/Pusat | Lacak resi, verifikasi surat, statistik agregat, SLA, dan antrean kerja. |

## 5. Arsitektur Sistem dan Spesifikasi Teknologi

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router.
- **State & validasi:** TanStack Query, React Hook Form, Zod.
- **Antarmuka:** lucide-react, Recharts, qrcode, `@zxing/browser` untuk pemindai QR, Sonner.
- **Backend & basis data:** Supabase Auth, PostgreSQL, Row Level Security (RLS), RPC, dan Storage privat.
- **Hosting:** Vercel untuk SPA; `vercel.json` mengarahkan rute SPA ke `index.html`.

Alur arsitektur:

```text
Browser (React SPA)
  ├── Supabase Auth          → autentikasi & sesi 7 akun demo
  ├── Supabase PostgREST     → baca data yang diizinkan RLS
  ├── Supabase RPC           → aksi transaksional (pengajuan, persetujuan, SLA, statistik)
  └── Supabase Storage       → foto pengaduan bersifat privat
             │
       PostgreSQL + RLS      → isolasi data per peran dan wilayah
```

Skema database tersedia sebagai migrasi SQL di [`supabase/migrations/`](supabase/migrations/) (18 berkas) dan data contoh di [`scripts/seed.ts`](scripts/seed.ts). Migrasi mencakup tabel domain, helper RLS, storage privat, RPC warga/admin, dan fungsi statistik.

## 6. Alur Pengguna

1. Warga masuk, memilih layanan, mengisi formulir, lalu mengirim pengajuan.
2. Admin RT memeriksa pengajuan sesuai wilayah dan menyetujui, meminta revisi, atau menolak dengan catatan sesuai aturan layanan.
3. Pengajuan yang disetujui diteruskan ke Admin RW, lalu Admin Pusat untuk keputusan akhir.
4. Warga memantau status, linimasa, tanggapan, dan kode resi; warga dapat memperbaiki pengajuan yang diminta revisi.
5. Surat yang terbit dapat dicetak ukuran A4 dan diverifikasi melalui QR atau kode verifikasi publik.
6. Admin Pusat mengelola program bansos dan aset serta memantau ringkasan operasional.

## 7. Menjalankan Karya (Instalasi Lokal)

### Prasyarat

- Node.js 20 atau 22 LTS dan npm
- Git
- Proyek Supabase (gratis) beserta Project URL, anon/publishable key, service role key, dan database password
- Akun Vercel (opsional, untuk deployment)

### Langkah Instalasi

```bash
npm install
```

Salin `.env.example` menjadi `.env.local`, lalu isi nilainya. **Jangan commit atau membagikan `.env.local`.**

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
VITE_DEMO_PASSWORD=<kata-sandi-demo>
VITE_PUBLIC_BASE_URL=http://localhost:5173
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon-public-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
DEMO_PASSWORD=<kata-sandi-demo>
```

- `SUPABASE_SERVICE_ROLE_KEY` hanya untuk skrip lokal/CI dan tidak boleh memakai awalan `VITE_` atau masuk ke bundle browser.
- `DEMO_PASSWORD` harus sama dengan `VITE_DEMO_PASSWORD` untuk seed dan tombol masuk cepat.

### Menyiapkan Database

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npm run db:push
npm run seed
```

`npm run db:push` menerapkan seluruh migrasi di `supabase/migrations/`. Alternatif tanpa CLI: jalankan berkas migrasi satu per satu sesuai urutan nama di **Supabase Dashboard → SQL Editor**. Setelah itu, `npm run seed` mengisi data demo (skrip bersifat idempoten dan mengosongkan data domain sebelum mengisi ulang).

### Menjalankan Aplikasi

```bash
npm run dev
```

Buka `http://localhost:5173`.

### Pemeriksaan Kualitas

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:rls   # memerlukan database ter-seed dan env skrip
```

### Deploy ke Vercel

1. Impor repository ini ke Vercel.
2. Tambahkan environment variable: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_DEMO_PASSWORD`, dan `VITE_PUBLIC_BASE_URL` (domain produksi tanpa slash akhir).
3. Build command `npm run build`, output directory `dist`.

## 8. Petunjuk Penggunaan dan Hasil Implementasi

### Alur Demonstrasi

1. Buka `/masuk`, gunakan tombol masuk cepat atau akun demo.
2. **Warga:** ajukan surat/pengaduan/bansos/aset melalui menu layanan, lalu pantau status dan linimasa.
3. **Admin RT → Admin RW → Admin Pusat:** setujui, minta revisi, atau tolak melalui antrean kerja sesuai wilayah.
4. **Surat terbit:** cetak A4, pindai QR, atau verifikasi kode di `/verifikasi/<kode>`.
5. **Publik:** lacak resi di `/lacak/<resi>` tanpa login; data pribadi tidak ditampilkan.
6. **Admin Pusat:** buka `/pusat` untuk statistik agregat, SLA, beban kerja, dan tren 30 hari.

### Akun Demonstrasi untuk Juri

Akun demonstrasi fiktif:

| Peran | Email | Wilayah |
| --- | --- | --- |
| Warga — Budi Santoso | `warga1@ladesa.demo` | RT 001 / RW 01 |
| Warga — Siti Aminah | `warga2@ladesa.demo` | RT 003 / RW 02 |
| Admin RT — Andi Pratama | `admin.rt001@ladesa.demo` | RT 001 |
| Admin RT — Dewi Lestari | `admin.rt003@ladesa.demo` | RT 003 |
| Admin RW — Rina Wulandari | `admin.rw01@ladesa.demo` | RW 01 |
| Admin RW — Agus Salim | `admin.rw02@ladesa.demo` | RW 02 |
| Admin Pusat — Suryadi | `admin.pusat@ladesa.demo` | Seluruh desa |

**Kata sandi tidak dicantumkan di README dan dikirim melalui kanal resmi pengumpulan.** Semua nama, akun, serta data di aplikasi merupakan data simulasi.

### Hasil Verifikasi

- Uji backend/RLS, konkurensi, isolasi peran/wilayah, Storage privat, dan rekonsiliasi statistik: **346 PASS, 0 FAIL**. Rincian ada di [`docs/testing/RLS-REPORT.md`](docs/testing/RLS-REPORT.md).
- Skrip pengujian dapat dijalankan ulang dengan `npm run test:rls` setelah `npm run seed`.
- Antarmuka responsif pada ukuran desktop, tablet, dan ponsel, dengan navigasi keyboard, skip-link, serta dialog yang dapat ditutup dengan Escape.

## 9. Tautan Karya dan Berkas Pengumpulan

Sesuai ketentuan pengumpulan IT Competition 2026 cabang Web Development:

- **Proposal singkat PDF:** [isi URL] — berkas final `WEBDEV_SMOKEBEEFJALAPENO_INSTITUTTEKNOLOGIPLN.pdf`, memuat Pendahuluan (Latar Belakang dan Identifikasi Masalah), Solusi dan Nilai Inovasi, Target Pengguna dan Fitur Utama, Arsitektur Sistem dan Spesifikasi Teknologi, Petunjuk Penggunaan dan Hasil Implementasi, serta Potensi Pengembangan.
- **Website live / demo aktif:** https://desa-administrative-sigma.vercel.app/
- **Repository GitHub publik:** https://github.com/mtaqinnaufal/desa-administrative — menyertakan kode sumber, migrasi database Supabase, skrip seed, dan README ini.

Nama file mengikuti format `CABANGLOMBA_NAMAKELOMPOK_ASALKAMPUS` (huruf kapital, dipisahkan underscore, tanpa spasi), yaitu `WEBDEV_SMOKEBEEFJALAPENO_INSTITUTTEKNOLOGIPLN.pdf`. Pastikan seluruh tautan dapat dibuka oleh panitia dan juri tanpa akses khusus.

## 10. Tim Pengembang

- **Tim:** Smoke Beef Jalapeno
- **Ketua tim:** Muhammad Ziqri Farezal
- **Anggota (1–3 orang):** Naufal Muttaqin, Muh. Raihan Huda Negara
- **Perguruan tinggi:** Institut Teknologi PLN

Jangan mencantumkan NIM, nomor telepon, atau data identitas pribadi yang tidak diperlukan.

## 11. Potensi Pengembangan

- Dukungan multi-desa/tenant dengan konfigurasi profil desa terpisah.
- Notifikasi WhatsApp/email untuk perubahan status dan pengingat SLA.
- Tanda tangan elektronik surat dan integrasi arsip dokumen.
- Mode offline/PWA untuk wilayah dengan koneksi terbatas.
- Ekspor laporan statistik dan audit log untuk kebutuhan pemerintah daerah.

## 12. Lisensi dan Atribusi

- **Library:** React dan React DOM (MIT), Vite (MIT), TypeScript (Apache-2.0), Tailwind CSS (MIT), Supabase JS (MIT), TanStack Query (MIT), React Router (MIT), React Hook Form (MIT), Zod (MIT), lucide-react (ISC), Recharts (MIT), qrcode (MIT), Sonner (MIT), Plus Jakarta Sans (SIL Open Font License 1.1). Lihat metadata lisensi paket di lockfile/node_modules untuk daftar lengkap dependensi transitif.
- **Aset:** tidak ada foto stok atau aset eksternal yang digunakan; ikon berasal dari lucide-react. Konten dan data desa dibuat fiktif untuk simulasi.
- Seluruh library dan komponen pihak ketiga digunakan sesuai lisensi masing-masing.

---

**IT Competition 2026**  
*Empowering Innovation Through Technology.*  
Diselenggarakan oleh HIMATIF Politeknik Negeri Indramayu.
