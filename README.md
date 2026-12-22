# LADESA — Layanan Administrasi Desa Terpadu

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** B — Organizational Management & Governance

**Tim:** [Isi nama tim dan anggota sebelum pengumpulan]

**Perguruan Tinggi:** [Isi nama perguruan tinggi]

**Status proyek:** Dalam pengembangan

## 1. Ringkasan Proyek

LADESA membantu warga Desa Sumbermakmur (desa simulasi) mengajukan layanan administrasi secara daring dan memantau prosesnya. Pengajuan diproses berjenjang oleh Admin RT, Admin RW, lalu Admin Pusat, dengan status, linimasa, catatan, dan indikator tenggat yang jelas.

Aplikasi menyediakan empat layanan: permohonan surat, pengaduan warga, pendaftaran bantuan sosial, dan peminjaman aset desa. Portal publik juga menyediakan informasi layanan, pelacakan kode resi, verifikasi surat, serta statistik agregat. Seluruh data penduduk dan wilayah dalam aplikasi ini adalah data fiktif untuk demonstrasi.

## 2. Kategori Studi Kasus

Pilih **satu** kategori yang sesuai:

- **A. Business & Enterprise Digitalization:** digitalisasi proses bisnis, produk, transaksi, dan persediaan.
- **B. Organizational Management & Governance:** pengajuan layanan, persetujuan, dan pemantauan administrasi organisasi.
- **C. Collaborative Digital Enterprise Platform:** manajemen proyek, kolaborasi, pembagian tugas, dan ringkasan aktivitas.

**Kategori terpilih:** B - Organizational Management & Governance. LADESA mendigitalisasi pengajuan layanan, persetujuan berjenjang, serta pemantauan administrasi organisasi desa.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Permohonan surat | Warga, Admin RT/RW, Admin Pusat | Enam jenis surat; persetujuan berjenjang; surat terbit bernomor, QR, dan cetak A4. |
| 2 | Pengaduan warga | Warga, Admin RT/RW, Admin Pusat | Pengaduan dengan foto opsional, tanggapan wajib di setiap tahap, dan linimasa. |
| 3 | Bantuan sosial | Warga, Admin RT/RW, Admin Pusat | Program dan pendaftaran dengan verifikasi, kuota, dan pencatatan penyaluran. |
| 4 | Peminjaman aset | Warga, Admin RT/RW, Admin Pusat | Katalog, cek ketersediaan, persetujuan, serta pencatatan pinjam-kembali. |
| 5 | Transparansi & dasbor | Publik, Admin wilayah, Admin Pusat | Lacak kode resi, statistik agregat, SLA, dan ringkasan beban kerja. |

## 4. Teknologi yang Digunakan

- Frontend: React, Vite, TypeScript, Tailwind CSS.
- Backend dan sumber data: Supabase Auth, PostgreSQL, Row Level Security (RLS), RPC, dan Storage privat.
- Hosting: Vercel (URL produksi ditambahkan setelah deployment).

## 5. Alur Pengguna

1. Warga masuk dengan akun demo, memilih layanan, mengisi formulir, lalu mengirim pengajuan.
2. Admin RT memeriksa pengajuan sesuai wilayah. Admin dapat menyetujui, meminta revisi dengan catatan, atau menolak dengan alasan.
3. Pengajuan yang disetujui RT diteruskan ke Admin RW, lalu Admin Pusat untuk keputusan akhir.
4. Warga melihat status, linimasa, catatan, dan kode resi. Jika diminta revisi, warga memperbaiki data dan mengirim ulang.
5. Untuk surat yang terbit, warga mencetak dokumen A4 dan memindai QR atau memasukkan kode verifikasi pada portal publik.
6. Admin Pusat mengelola program bansos dan aset; dasbor menampilkan ringkasan data serta SLA.

## 6. Menjalankan Karya

Prasyarat: Node.js 20 atau 22 LTS, npm, Git, dan proyek Supabase.

```bash
npm install
```

Salin `.env.example` menjadi `.env.local`, lalu isi variabel Supabase dan kata sandi akun demo. Jangan membagikan atau meng-commit `.env.local`.

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npm run db:push
npm run seed
npm run dev
```

Untuk pemeriksaan: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, dan `npm run test:rls`.

## 7. Pengujian Fungsional

| Skenario | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| Login dan guard peran | Akun demo menuju halaman perannya; rute terlindungi meminta login | Belum dijalankan | Dalam pengembangan |
| Alur persetujuan layanan | RT -> RW -> Admin Pusat; status dan linimasa sesuai | Belum dijalankan | Dalam pengembangan |
| Isolasi data RLS | Data hanya dapat diakses sesuai hak dan wilayah | Belum dijalankan | Dalam pengembangan |
| Navigasi papan ketik | Fokus terlihat dan kontrol utama dapat digunakan tanpa mouse | Belum dijalankan | Dalam pengembangan |
| Tampilan mobile | Halaman responsif pada lebar 360 px | Belum dijalankan | Dalam pengembangan |

## 8. Tautan Karya

- **Website yang sudah di-deploy:** Akan ditambahkan setelah deployment produksi.
- **Repository source code:** https://github.com/mtaqinnaufal/desa-administrative
- **Video demo (maksimal 3 menit):** Akan ditambahkan setelah rekaman selesai.
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** Akan ditambahkan setelah dokumen ringkasan selesai.

Pastikan seluruh tautan dapat diakses oleh dewan juri selama penjurian.

## 9. Akun Demonstrasi untuk Juri

Jika aplikasi memerlukan login, sediakan akun demonstrasi. **Kirimkan kredensial melalui kanal pengumpulan resmi atau jalur privat panitia, bukan di README publik.**

## 10. Tim Pengembang

Tuliskan nama anggota bila seluruhnya menyetujui publikasi informasi tersebut. Jangan mencantumkan NIM, nomor telepon, atau data identitas pribadi pada repository publik jika tidak diperlukan.

## 11. Lisensi dan Atribusi

Lisensi proyek dan atribusi aset akan dikonfirmasi tim sebelum pengumpulan. Library pihak ketiga dicantumkan sesuai lisensinya. Data aplikasi bersifat fiktif untuk simulasi.

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
