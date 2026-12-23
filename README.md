# LADESA — Layanan Administrasi Desa Terpadu

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** B — Organizational Management & Governance<br>
**Tim:** [isi nama tim dan anggota]<br>
**Perguruan Tinggi:** [isi nama perguruan tinggi]<br>
**Status proyek:** Implementasi dan verifikasi rilis

## 1. Ringkasan Proyek

LADESA adalah portal layanan administrasi untuk Desa Sumbermakmur, sebuah desa simulasi. Warga dapat mengajukan layanan secara daring, mengikuti status dan linimasa, serta menerima catatan petugas. Admin memproses permohonan berjenjang sesuai peran dan wilayah. Data yang digunakan seluruhnya fiktif.

## 2. Kategori Studi Kasus

**B. Organizational Management & Governance.** LADESA mendigitalisasi pengajuan layanan, persetujuan berjenjang, dan pemantauan administrasi desa.

## 3. Fitur Utama

| Fitur | Peran | Ringkasan |
| --- | --- | --- |
| Permohonan surat | Warga, Admin RT/RW/Pusat | Enam jenis surat, persetujuan berjenjang, nomor surat, QR verifikasi, dan cetak A4. |
| Pengaduan warga | Warga, Admin RT/RW/Pusat | Pengaduan dengan foto opsional, tanggapan pada setiap aksi, dan linimasa. |
| Bantuan sosial | Warga, Admin RT/RW/Pusat | Informasi program, pendaftaran, pemeriksaan kuota, dan pencatatan penyaluran. |
| Peminjaman aset | Warga, Admin RT/RW/Pusat | Katalog, pemeriksaan ketersediaan, persetujuan, dan siklus pinjam-kembali. |
| Portal dan dasbor | Publik, Admin wilayah/Pusat | Lacak resi, verifikasi surat, statistik agregat, SLA, dan antrean kerja. |

## 4. Teknologi yang Digunakan

- React, Vite, TypeScript, Tailwind CSS, React Router.
- TanStack Query, React Hook Form, Zod, lucide-react, Recharts, qrcode, Sonner.
- Supabase Auth, PostgreSQL, Row Level Security (RLS), RPC, dan Storage privat.
- Vercel untuk hosting SPA; `vercel.json` mengarahkan rute SPA ke `index.html`.

## 5. Alur Pengguna

1. Warga masuk, memilih layanan, mengisi formulir, lalu mengirim pengajuan.
2. Admin RT memeriksa pengajuan sesuai wilayah dan menyetujui, meminta revisi, atau menolak dengan catatan sesuai aturan layanan.
3. Pengajuan yang disetujui diteruskan ke Admin RW, lalu Admin Pusat untuk keputusan akhir.
4. Warga memantau status, linimasa, tanggapan, dan kode resi; warga dapat memperbaiki pengajuan yang diminta revisi.
5. Surat yang terbit dapat dicetak ukuran A4 dan diverifikasi melalui QR atau kode verifikasi publik.
6. Admin Pusat mengelola program bansos dan aset serta memantau ringkasan operasional.

## 6. Menjalankan Karya

Prasyarat: Node.js 20 atau 22 LTS, npm, Git, dan proyek Supabase yang telah ditautkan.

```bash
npm install
```

Salin `.env.example` ke `.env.local`. Isi konfigurasi lokal berikut sesuai proyek; jangan commit atau membagikan `.env.local`:

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_DEMO_PASSWORD=
VITE_PUBLIC_BASE_URL=http://localhost:5173
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DEMO_PASSWORD=
```

`SUPABASE_SERVICE_ROLE_KEY` hanya untuk skrip lokal/CI dan tidak boleh memakai awalan `VITE_` atau masuk ke bundle browser. `DEMO_PASSWORD` harus sama dengan `VITE_DEMO_PASSWORD` untuk seed dan tombol masuk cepat.

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npm run db:push
npm run seed
npm run dev
```

Perintah pemeriksaan: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, dan `npm run test:rls` (yang terakhir memerlukan database demo ter-seed dan env skrip). Migrasi dapat diterapkan dengan `npm run db:push`; seed dapat dijalankan ulang untuk mengisi data demo.

## 7. Pengujian Fungsional

Hasil backend/RLS terperinci ada di [`docs/testing/RLS-REPORT.md`](docs/testing/RLS-REPORT.md). Laporan itu mencatat seed PASS, uji RLS **346 PASS / 0 FAIL**, seluruh pemeriksaan statis PASS, dan skenario T-02…T-13. Status di bawah membedakan uji otomatis/backend dari uji frontend manual; skenario yang tidak tercatat belum diklaim lulus.

| ID | Ringkasan | Hasil yang tercatat |
| --- | --- | --- |
| T-01 | Login akun demo, tombol cepat, logout, guard dan sesi | PASS terbatas — jalur masuk cepat Admin RT berhasil; alur semua peran, sesi setelah refresh, dan logout yang mengakhiri sesi belum diverifikasi menyeluruh. |
| T-02–T-05 | Isolasi data antar-akun/wilayah dan akses anon | PASS — laporan RLS, 346 pemeriksaan keseluruhan. |
| T-06–T-07 | Verifikasi surat dan lacak resi tanpa PII | PASS — laporan RLS. |
| T-08–T-11 | Alur surat, pengaduan, bansos, aset, dan konkurensi | PASS — laporan RLS. Catatan: uji upload batas ukuran/format antarmuka tetap perlu smoke test browser. |
| T-12–T-13 | SLA dan rekonsiliasi statistik | PASS — laporan RLS. |
| T-14 | Validasi formulir semua modul, ringkasan error dan fokus error pertama | Belum diuji lintas-modul; belum ada bukti uji form invalid pada browser untuk rilis ini. |
| T-15 | Keyboard-only dan viewport 360/768/1440, dialog Esc | PASS parsial — skip-link, nav publik/RT, dialog logout Tab trap/Escape/fokus kembali; beranda + antrean RT tanpa overflow pada 360×800, 768×1024, 1440×900; belum semua alur. |
| T-16 | Lighthouse Accessibility ≥ 90 | PASS parsial — Lighthouse mobile `/` = 100 dan `/masuk` = 100. `/app` belum diuji; audit `/admin` headless diarahkan ke login sehingga tidak valid. |
| T-17 | Cetak A4 dan pindai QR | Belum diuji ulang di browser untuk rilis ini; lihat laporan Track A untuk bukti perbaikan print. |
| T-18 | Preview/live, tautan, dan deep-link setelah refresh | PASS parsial secara lokal — refresh langsung `/verifikasi/VRF-AAAA-BBBB` dan `/lacak/LDS-ADU-2612-ABC234` mengembalikan HTTP 200. Rute terjaga `/app/surat/...` dan `/pusat` belum diuji dengan peran yang tepat; deployment Vercel belum tersedia untuk smoke test Incognito. |

Pemeriksaan kode pada task QA: tidak ditemukan pemanggilan `alert()` atau `confirm()` pada `src/`. Browser console pada preview lokal mencatat permintaan `/favicon.ico` 404 karena aset favicon belum tersedia. Hasil lint/typecheck/test/build terbaru dicatat di status Track B; uji RLS dan backend dirinci di [`docs/testing/RLS-REPORT.md`](docs/testing/RLS-REPORT.md).

## 8. Tautan Karya

- **Website live:** [isi URL]
- **Repository:** [isi URL]
- **Video demo (maksimal 3 menit):** [isi URL]
- **Dokumen ringkasan PDF (3–5 halaman):** [isi URL]

Ganti placeholder setelah tautan final tersedia dan pastikan seluruh tautan dapat dibuka oleh juri.

## 9. Akun Demonstrasi untuk Juri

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

## 10. Tim Pengembang

- **Tim:** [isi nama tim]
- **Anggota:** [isi nama anggota yang menyetujui publikasi]
- **Perguruan tinggi:** [isi nama perguruan tinggi]

Jangan mencantumkan NIM, nomor telepon, atau data identitas pribadi yang tidak diperlukan.

## 11. Lisensi dan Atribusi

- **Usulan lisensi kode:** MIT — menunggu konfirmasi manusia/tim sebelum pengumpulan. Belum ada lisensi final yang diklaim.
- **Library:** React dan React DOM (MIT), Vite (MIT), TypeScript (Apache-2.0), Tailwind CSS (MIT), Supabase JS (MIT), TanStack Query (MIT), React Router (MIT), React Hook Form (MIT), Zod (MIT), lucide-react (ISC), Recharts (MIT), qrcode (MIT), Sonner (MIT), Plus Jakarta Sans (SIL Open Font License 1.1). Lihat metadata lisensi paket di lockfile/node_modules untuk daftar lengkap dependensi transitif.
- **Aset:** tidak ada foto stok atau aset eksternal yang digunakan; ikon berasal dari lucide-react. Konten dan data desa dibuat fiktif untuk simulasi.

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
