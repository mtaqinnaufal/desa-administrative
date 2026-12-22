# LADESA — Product Requirements Document (PRD)

| Atribut | Nilai |
| --- | --- |
| **Nama Produk** | LADESA — Layanan Administrasi Desa Terpadu |
| **Versi Dokumen** | 1.0 |
| **Tanggal** | 22 Desember 2026 |
| **Status** | Disetujui pengguna untuk implementasi (22 Desember 2026) |
| **Kompetisi** | AXIS 2026 — Frontend Development Competition (rangkaian GALAKSI 2026) |
| **Kategori Studi Kasus** | B — Organizational Management & Governance |
| **Studi Kasus** | Pemerintahan Desa — desa fiktif Sumbermakmur, Kec. Sukamaju, Kab. Cendana |
| **Tenggat Pengumpulan** | 25 Desember 2026, 23.59 WIB |
| **Masa Penilaian** | 26–27 Desember 2026 |
| **Dokumen Acuan** | [Guidebook resmi AXIS 2026](https://axis-competition.github.io/axis-2026/guidebook.html) (diakses 22 Desember 2026) |
| **Bahasa Produk** | Indonesia |

> Dokumen ini adalah PRD perencanaan untuk membangun produk dan menyusun luaran lomba. PRD **bukan** pengganti Dokumen Ringkasan Karya PDF 3–5 halaman yang diwajibkan guidebook; PRD menjadi sumber materi untuk dokumen tersebut (lihat Lampiran A).

---

## 1. Executive Summary

### 1.1 Problem Statement

Warga desa masih mengurus surat keterangan, pengaduan, bantuan sosial, dan peminjaman aset secara manual atau lewat pesan pribadi: harus datang berulang, status pengajuan tidak jelas, berkas mudah tercecer, dan keputusan pejabat sulit ditelusuri. Di sisi perangkat desa, persetujuan berjenjang RT → RW → desa tidak tercatat rapi, nomor surat dan arsip dikelola manual, serta tidak ada gambaran beban kerja dan keterlambatan layanan.

### 1.2 Proposed Solution

**LADESA** adalah aplikasi web pelayanan administrasi desa yang menyatukan **empat layanan** — permohonan surat (6 jenis), pengaduan warga, pendaftaran program bantuan sosial, dan peminjaman aset desa — dalam satu mesin alur persetujuan berjenjang **Warga → Admin RT → Admin RW → Admin Pusat**. Warga memantau status dan riwayat secara transparan; Admin RT/RW hanya mengakses wilayahnya; Admin Pusat memperoleh nomor surat otomatis, verifikasi surat ber-QR, dasbor beban kerja, indikator SLA, dan audit trail. Portal publik menampilkan statistik layanan, katalog, verifikasi surat, dan pelacakan via kode resi tanpa data pribadi.

### 1.3 Success Criteria (KPI)

| # | KPI | Definisi Terukur |
| --- | --- | --- |
| K1 | **Keberfungsian penuh** | 100% alur utama 4 modul dapat diselesaikan dari pengajuan sampai status akhir memakai akun demo; setiap transisi tercatat di audit trail; indikator SLA dan seluruh angka dasbor cocok dengan data uji (pemeriksaan sampling 100% lulus). |
| K2 | **Isolasi akses** | 100% skenario negatif RLS lulus: Warga tidak dapat membaca/mengubah data Warga lain; Admin RT/RW tidak dapat membaca atau memproses data di luar wilayahnya; tidak ada data sensitif yang dapat diambil tanpa login. |
| K3 | **Transparansi publik** | Verifikasi surat via QR/kode dan pelacakan via kode resi berfungsi tanpa login serta menampilkan **0** NIK, alamat lengkap, atau nama lengkap; statistik publik teragregasi. |
| K4 | **Kualitas UI/UX** | Tidak ada horizontal scroll pada viewport 360×800 dan 1440×900; seluruh kontrol dapat dijangkau keyboard dengan fokus terlihat; kontras teks ≥ 4,5:1; semua formulir menampilkan validasi dan umpan balik; Lighthouse Accessibility ≥ 90 pada halaman utama. |
| K5 | **Kesiapan lomba** | Live URL aktif, repo publik mengikuti `submission-template`, README memuat petunjuk alur, PDF ringkasan 3–5 halaman, video demo ≤ 3 menit, dan seluruh tautan dapat dibuka dalam mode Incognito selama 26–27 Desember 2026. |

### 1.4 Konteks Kompetisi & Batasan Wajib

- **Kategori B — Organizational Management & Governance**: fokus tata kelola administrasi, manajemen pelayanan, alur persetujuan berkas, dan transparansi operasional; aplikasi wajib mencakup pengajuan layanan, persetujuan berjenjang, dan pemantauan status.
- **Teknis**: frontend HTML5/CSS3/JavaScript (framework bebas); data contoh boleh JSON lokal, penyimpanan browser, atau API. LADESA memakai **Supabase** (opsi API/database diizinkan).
- **Standar minimum**: live deployment publik; fitur inti bekerja nyata hulu–hilir; responsif desktop & smartphone; navigasi keyboard dan fokus terlihat; validasi formulir jelas; aset open source patuh lisensi.
- **Luaran**: dokumen ringkasan PDF 3–5 halaman; URL live + repo GitHub publik dengan struktur `submission-template`; video demo ≤ 3 menit (YouTube/Google Drive, publik/unlisted); akun demo (jika berlogin) dikirim melalui kanal pengumpulan resmi/panitia, **bukan di README publik**.
- **Jadwal**: pendaftaran & pengumpulan diperpanjang sampai **25 Desember 2026, 23.59 WIB**; penilaian 26–27 Desember; pemenang 28 Desember 2026. Dari tanggal PRD, tersisa **±3 hari kerja**.
- **Bobot penilaian**: Fungsionalitas & Implementasi 35% · Analisis & Perancangan Sistem 30% · UI/UX & Responsivitas 20% · Inovasi, Manfaat & Kelayakan 15%. Pemetaan ke fitur ada di Lampiran A.

### 1.5 Ringkasan Keputusan Produk

| Topik | Keputusan |
| --- | --- |
| Organisasi sasaran | Pemerintahan desa/kelurahan, **satu desa simulasi** dengan data contoh |
| Identitas desa | **Desa Sumbermakmur**, Kec. Sukamaju, Kab. Cendana (fiktif); 2 RW (RW 01–02), 4 RT (RT 001–002 di RW 01; RT 003–004 di RW 02) |
| Nama & visual | **LADESA**; hijau-mint + amber, latar terang, modern & ramah; tipografi Plus Jakarta Sans |
| Cakupan layanan | **Paket layanan lengkap**: surat, pengaduan, bantuan sosial, peminjaman aset — keempatnya **setara dalam** (pengajuan, approval berjenjang, tracking, laporan) |
| Peran | Warga, Admin RT, Admin RW, **Admin Pusat** (operator + kepala desa digabung); izin mengikuti peran, wilayah, dan tahap |
| Rantai persetujuan | Warga → Admin RT → Admin RW → Admin Pusat; aksi **Setujui / Minta Revisi / Tolak**; warga dapat membatalkan sebelum keputusan |
| Autentikasi | Supabase Auth email+password + RLS; halaman login dengan tombol **masuk cepat** tiap akun demo |
| Data | Supabase (PostgreSQL, Auth, RLS, Storage untuk foto pengaduan) |
| Frontend | React + Vite + TypeScript + Tailwind CSS |
| Portal publik | Profil desa, program bansos, katalog aset, statistik layanan, verifikasi surat via QR/kode, lacak status via kode resi (tanpa data pribadi) |
| Diferensiasi | SLA per tahap dengan indikator, audit trail lengkap, dasbor analitik Admin Pusat |
| Luaran | Live URL, repo `submission-template`, PDF 3–5 halaman, video ≤ 3 menit |

### 1.6 Analisis Kompetitor & Diferensiasi

Riset kualitatif terhadap produk dan literatur yang tersedia publik (diakses 22 Desember 2026). Klaim fitur kompetitor mengacu pada materi publik masing-masing; bukan hasil pengujian langsung.

| Produk / Sumber | Kekuatan | Keterbatasan / Celah untuk LADESA |
| --- | --- | --- |
| **SIRAGA** — jurnal JPI Unila ([DOI](https://doi.org/10.23960/jpi.v7n1.333)) | Sistem persuratan web dengan peran warga, RT, RW, Kepala Desa; verifikasi berjenjang; warga memantau pengajuan | Fokus pada surat saja; tidak mencakup pengaduan, bansos, peminjaman aset; tidak dijelaskan portal transparansi publik, kode resi, SLA, atau dasbor analitik |
| **SIVADES / SistemDesa.id** ([situs](https://sistemdesa.id), [fitur pelayanan](https://sistemdesa.id/fitur/pelayanan)) | Pengajuan surat via ponsel/anjungan mandiri, verifikasi Sekdes, persetujuan Kepala Desa, QR verifikasi publik tanpa mengekspos NIK; multi-tenant | Produk komersial multi-desa dengan rantai Sekdes→Kades (bukan RT→RW→Desa); fokus e-surat; tidak menonjolkan indikator SLA publik, kode resi, atau transparansi 4 layanan |
| **Mandala** (Padika.Net) ([halaman produk](https://padika.net/produk/mandala)) | Alur pengajuan 4 tingkat Warga→RT→RW→Desa, audit trail, pelaporan berkala, PWA | Produk komersial dengan modul luas (kependudukan, pengaduan, publikasi) yang lebih berat diadopsi; tidak ditemukan penekanan pada verifikasi QR surat/publik, SLA per tahap, dan dasbor beban kerja |
| **SiDesa** (Timacodecraft) ([artikel](https://timacodecraft.com/blog/sidesa-transformasi-digital-desa)) | Pemisahan peran Operator Pelayanan, Sekretaris Desa, Kepala Desa; persetujuan dokumen berlapis; QR verifikasi surat | Rantai tidak mencakup RT/RW; materi berupa artikel produk, bukan evaluasi independen; fokus surat |
| **OpenSID** ([wiki perbandingan](https://github.com/OpenSID/OpenSID/wiki/Perbandingan-OpenSID-dengan-Sideka-NG), [layanan mandiri](https://github.com/OpenSID/OpenSID/wiki/Menggunakan-Layanan-Mandiri), [issue #7895](https://github.com/OpenSID/OpenSID/issues/7895), [issue #3304](https://github.com/OpenSID/OpenSID/issues/3304)) | SID open source matang; modul Layanan Surat dan Layanan Mandiri; pengaturan syarat surat per desa | Kelompok pengguna OpenSID dinilai belum selaras dengan tugas perangkat desa (issue #7895); alur persetujuan berjenjang RT/RW dan transparansi status warga bukan inti; instalasi/operasional lebih berat |
| **Website desa informatif** ([Desapedia](https://desapedia.com/cara-membangun-website-desa-profesional-dan-informatif-panduan-lengkap-smart-village), [SIMSA Sriwidadi](https://sriwidadi.simsa.id/artikel/2024/11/11/10-alasan-website-desa-sulit-berkembang)) | Menyediakan informasi profil dan kegiatan desa | Banyak berhenti sebagai situs informasi, terbengkalai/kedaluwarsa, tidak melayani pengajuan warga |
| **Literatur layanan desa** ([Jurnal JUILMU](https://jurnal.yayasanyutapendidikancerdas.com/index.php/juilmu/article/view/216), [Global Abdimas](https://doi.org/10.51577/globalabdimas.v5i2.819)) | Menunjukkan masalah nyata: birokrasi lambat, transparansi rendah, kebutuhan kesederhanaan layanan | Kebutuhan yang belum konsisten dijawab produk yang memadukan persetujuan berjenjang, SLA, dan keterbukaan |

**Sintesis celah yang diambil LADESA**

1. **Layanan terfragmentasi** — kompetitor umumnya berfokus pada surat; LADESA menyatukan empat layanan dengan pola persetujuan dan evaluasi konsisten.
2. **Transparansi sebagian** — verifikasi QR dan timeline sudah ada di sebagian produk, tetapi jarang disertai SLA per tahap yang terlihat warga dan publik.
3. **Akuntabilitas keputusan** — audit trail dan dasbor beban kerja per wilayah masih jarang ditonjolkan; LADESA menjadikannya inti.
4. **Keselarasan peran RT/RW** — pemisahan akses berdasarkan wilayah dan tahap diterapkan ketat melalui RLS, bukan sekadar tampilan menu.
5. **Akses publik tanpa membuka privasi** — kode resi, statistik agregat, dan verifikasi surat dengan nama disamarkan.
6. **Kesiapan adopsi** — alur dibuat sederhana dan berbahasa Indonesia, dengan data demo realistis sehingga juri dan perangkat desa dapat mencoba tanpa pelatihan.

**Posisi orisinalitas**: pencarian cepat nama "LADESA — Layanan Administrasi Desa Terpadu" tidak menemukan produk dengan nama identik. Riset kompetitor di atas adalah analisis sekunder; sebelum pengumpulan, pastikan tidak ada pelanggaran HKI dan cantumkan atribusi. Nama tetap dapat diganti bila ditemukan benturan.

---

## 2. User Experience & Functionality

### 2.1 User Personas

#### P1 — Warga Desa (pengguna utama layanan)
- **Wants:** mengajukan surat/pengaduan/bansos/peminjaman aset dari ponsel tanpa datang berulang; mengetahui posisi pengajuan dan siapa yang sedang memproses; memperoleh surat yang sah dan mudah diverifikasi.
- **Cares about:** langkah sederhana dan berbahasa Indonesia; status dan riwayat yang jelas; privasi NIK/alamat; umpan balik saat ada kesalahan isian.
- **Frustrations:** bolak-balik ke balai desa; status tidak jelas; diminta data yang sama berulang; tidak tahu mengapa pengajuan ditolak/direvisi.

#### P2 — Admin RT
- **Wants:** memverifikasi pengajuan warga di RT-nya dengan cepat dari desktop maupun ponsel; melihat antrean tugas dan tenggat; memberikan catatan yang tercatat.
- **Cares about:** hanya melihat dan memproses data RT-nya; keputusan berbasis data yang cukup; jejak tindakan yang tidak bisa diubah diam-diam.
- **Frustrations:** pengajuan lewat WA/lisan tidak terdokumentasi; diminta menyetujui tanpa kelengkapan; tidak tahu pengajuan mana yang mendekati tenggat.

#### P3 — Admin RW
- **Wants:** memverifikasi pengajuan dari RT di bawah RW-nya; memantau RT yang lambat; memastikan kelayakan sebelum diteruskan ke Pusat.
- **Cares about:** kewenangan wilayah RW; konsistensi data antar-RT; kejelasan alasan revisi/penolakan.
- **Frustrations:** berkas fisik menumpuk; status tidak sinkron dengan RT dan Pusat; rekap manual memakan waktu.

#### P4 — Admin Pusat (operator desa + kepala desa, digabung)
- **Wants:** satu tempat untuk memproses keputusan akhir semua layanan, mengelola program bansos dan katalog aset, menerbitkan nomor surat otomatis, serta memantau SLA, beban kerja, dan keterlambatan.
- **Cares about:** akuntabilitas dan audit trail; keamanan data warga; penomoran surat yang benar dan tidak ganda; kelayakan penerima bansos dan ketersediaan aset.
- **Frustrations:** rekap dan laporan manual; arsip/nomor surat kacau; tidak ada gambaran performa layanan; keputusan lisan sulit dipertanggungjawabkan.

### 2.2 Peran, Wilayah, dan Matriks Izin

| Kemampuan | Warga | Admin RT | Admin RW | Admin Pusat | Publik (tanpa login) |
| --- | --- | --- | --- | --- | --- |
| Lihat profil desa, program bansos, katalog aset, statistik agregat | Ya | Ya | Ya | Ya | Ya |
| Verifikasi surat via QR/kode & lacak kode resi | Ya | Ya | Ya | Ya | Ya (data terbatas) |
| Buat pengajuan (surat/pengaduan/bansos/aset) | Milik sendiri | — | — | — | — |
| Lihat daftar & detail pengajuan | Milik sendiri | Hanya RT-nya | Hanya RT dalam RW-nya | Semua | — |
| Aksi Setujui / Minta Revisi / Tolak | — | Tahap RT, RT-nya | Tahap RW, RW-nya | Tahap Pusat, semua wilayah | — |
| Kirim revisi & batalkan pengajuan | Milik sendiri, saat status sesuai | — | — | — | — |
| Kelola program bansos & katalog aset | — | — | — | Ya | — |
| Tandai penyaluran bansos / siklus peminjaman aset | — | — | — | Ya | — |
| Lihat dasbor wilayah | — | RT-nya | RW-nya | Semua | Statistik agregat saja |
| Lihat audit trail pengajuan | Milik sendiri | Wilayahnya | Wilayahnya | Semua | Tidak (kecuali tahap publik tanpa catatan) |

**Aturan scope data:** Admin RT terikat `rt_id`; Admin RW terikat `rw_id`; Admin Pusat tidak terikat wilayah. Kepemilikan dan scope ditentukan di basis data (RLS + RPC), bukan hanya penyembunyian menu di frontend.

### 2.3 Arsitektur Informasi & Layar Utama

**Area publik (tanpa login)**
- `/` **Beranda**: profil singkat Desa Sumbermakmur, pintasan layanan, ringkasan statistik layanan (total pengajuan, selesai, rata-rata waktu proses, tingkat persetujuan), program bansos aktif, katalog aset.
- `/layanan` **Informasi layanan**: penjelasan 4 layanan, 6 jenis surat beserta persyaratan, alur persetujuan, dan SLA.
- `/bansos` **Program bantuan sosial**: daftar program (status buka/tutup, periode, kuota terisi/total, syarat).
- `/aset` **Katalog aset desa**: daftar aset (kategori, deskripsi, stok total, kondisi).
- `/verifikasi` dan `/verifikasi/:kode` **Verifikasi surat**: input kode manual atau dari QR.
- `/lacak` dan `/lacak/:kode` **Lacak pengajuan**: input kode resi; menampilkan jenis layanan, status, dan linimasa tahap tanpa data pribadi.
- `/masuk` **Login**: form email+password dan tombol **Masuk cepat** untuk akun demo (Warga, Admin RT 001, Admin RW 01, Admin Pusat).

**Area Warga (login)**
- `/app` **Dasbor Warga**: ringkasan pengajuan saya per modul, yang perlu direvisi, dan tautan cepat.
- `/app/surat` daftar + `/app/surat/baru` formulir + `/app/surat/:id` detail (status, linimasa, SLA, catatan, form revisi, tombol batalkan, tombol cetak/unduh surat bila terbit, QR & kode verifikasi).
- `/app/pengaduan` daftar + `/app/pengaduan/baru` + `/app/pengaduan/:id` detail (tanggapan tiap tahap, kirim revisi, batalkan).
- `/app/bansos` daftar program + `/app/bansos/:programId/daftar` formulir pendaftaran + `/app/bansos/pengajuan/:id` detail.
- `/app/aset` katalog + `/app/aset/baru` formulir peminjaman (cek ketersediaan) + `/app/aset/:id` detail.
- `/app/profil` data akun (read-only data kependudukan; hanya info kontak dapat diubah bila diaktifkan).

**Area Admin RT/RW**
- `/admin` **Dasbor wilayah**: kartu Menunggu Tindakan Saya, Mendekati Tenggat, Terlambat, Selesai; daftar antrean per modul.
- `/admin/antrean` daftar gabungan semua modul dengan filter modul, status, dan pencarian; urut tenggat terdekat.
- `/admin/:modul/:id` detail pengajuan wilayahnya: data pemohon, isi pengajuan, linimasa, audit trail, panel aksi (Setujui / Minta Revisi / Tolak + catatan).
- `/admin/riwayat` riwayat tindakan admin tersebut.

**Area Admin Pusat**
- `/pusat` **Dasbor analitik**: KPI & grafik (lihat 2.10).
- `/pusat/antrean` antrean tahap Pusat semua modul + filter; detail & panel aksi.
- `/pusat/surat` daftar semua surat (status, nomor surat bila terbit, tautan verifikasi).
- `/pusat/pengaduan` daftar semua pengaduan + penutupan/penyelesaian.
- `/pusat/bansos` kelola program (buat; ubah data inti hanya selama belum ada pendaftaran sesuai 2.7; buka/tutup; lihat pendaftar & putuskan) + catat penyaluran.
- `/pusat/aset` kelola katalog aset + daftar peminjaman + tandai dipinjam/dikembalikan.
- `/pusat/riwayat` log aktivitas terbaru (audit trail).

**Pola navigasi:** sidebar di desktop, drawer/bottom navigation di ponsel; *skip link* ke konten; penanda peran & wilayah aktif selalu terlihat; status aktif dengan `aria-current`. Setiap halaman menyediakan keadaan *loading*, *empty*, *error + coba lagi*, dan *sukses*.

### 2.4 Mesin Alur Persetujuan Bersama

Seluruh modul memakai satu mesin status dan aksi yang sama agar perilaku konsisten dan komponen dapat digunakan ulang.

```mermaid
stateDiagram-v2
    [*] --> menunggu_rt: Warga mengajukan
    menunggu_rt --> menunggu_rw: Admin RT Setujui
    menunggu_rt --> revisi: Admin RT Minta Revisi
    menunggu_rt --> ditolak: Admin RT Tolak
    menunggu_rw --> menunggu_pusat: Admin RW Setujui
    menunggu_rw --> revisi: Admin RW Minta Revisi
    menunggu_rw --> ditolak: Admin RW Tolak
    menunggu_pusat --> final: Admin Pusat Setujui
    menunggu_pusat --> revisi: Admin Pusat Minta Revisi
    menunggu_pusat --> ditolak: Admin Pusat Tolak
    revisi --> menunggu_rt: Warga kirim revisi (kembali ke tahap peminta)
    revisi --> menunggu_rw: Warga kirim revisi
    revisi --> menunggu_pusat: Warga kirim revisi
    menunggu_rt --> dibatalkan: Warga batalkan
    menunggu_rw --> dibatalkan: Warga batalkan
    menunggu_pusat --> dibatalkan: Warga batalkan
    revisi --> dibatalkan: Warga batalkan
```

**Status dasar & label UI**

| Status | Label UI | Arti |
| --- | --- | --- |
| `menunggu_rt` | Menunggu Verifikasi RT | Menunggu aksi Admin RT di wilayah pengajuan |
| `menunggu_rw` | Menunggu Verifikasi RW | Sudah disetujui RT, menunggu Admin RW |
| `menunggu_pusat` | Menunggu Keputusan Admin Pusat | Sudah disetujui RW, menunggu keputusan akhir |
| `revisi` | Perlu Revisi Warga | Admin meminta perbaikan; menunggu warga mengirim ulang |
| `ditolak` | Ditolak | Keputusan final negatif dengan alasan |
| `dibatalkan` | Dibatalkan | Warga membatalkan sebelum keputusan akhir |
| **Final sukses per modul** | Surat: `disetujui` (Surat Terbit); Pengaduan: `selesai`; Bansos: `disetujui` → `tersalurkan`; Aset: `disetujui` → `dipinjam` → `dikembalikan` | Lihat detail tiap modul |

**Aturan transisi (berlaku semua modul)**

1. Admin hanya dapat beraksi jika status sesuai tahapnya **dan** pengajuan berada dalam wilayahnya (RT/RW) atau Admin Pusat.
2. **Setujui**: catatan opsional, kecuali Pengaduan mewajibkan tanggapan di setiap tahap. Meneruskan ke tahap berikutnya atau ke status final sukses modul.
3. **Minta Revisi**: catatan **wajib** (minimal 10 karakter, maksimal 500). Status menjadi `revisi` dan `return_stage` menyimpan tahap peminta (`rt`/`rw`/`pusat`). Tenggat SLA tahap tersebut dijeda.
4. **Tolak**: catatan **wajib** (minimal 10 karakter). Status final `ditolak`; tidak dapat diubah lagi.
5. **Kirim Revisi** (Warga): hanya saat status `revisi`; warga memperbaiki isian yang diminta lalu mengirim. Status kembali ke `menunggu_rt`/`menunggu_rw`/`menunggu_pusat` sesuai `return_stage`; tahap tujuan dimulai dengan **tenggat SLA baru**.
6. **Batalkan** (Warga): hanya saat status `menunggu_rt`, `menunggu_rw`, `menunggu_pusat`, atau `revisi`; perlu konfirmasi. Status final `dibatalkan`. Tidak dapat dibatalkan setelah `disetujui`/`selesai`/`ditolak`.
7. Setiap transisi menulis satu baris **audit trail** dalam transaksi yang sama (pelaku, peran, waktu, aksi, tahap, catatan). Audit trail tidak dapat diubah/dihapus melalui aplikasi.
8. Tombol aksi yang tidak tersedia untuk peran/status tidak ditampilkan; percobaan langsung ke API ditolak RLS/RPC dengan pesan kesalahan yang jelas.
9. Semua waktu disimpan UTC (`timestamptz`) dan ditampilkan dalam **WIB (Asia/Jakarta)**.

### 2.5 Modul 1 — Permohonan Surat

**Tujuan:** warga mengajukan surat keterangan; Admin RT, RW, dan Pusat memverifikasi berjenjang; surat terbit otomatis dengan nomor unik, siap cetak, dan dapat diverifikasi publik.

**Jenis surat & formulir (6 jenis, data jenis dikelola sistem/seed)**

| Kode | Jenis Surat | Field Tambahan Wajib (di luar data profil) | Persyaratan yang Ditampilkan |
| --- | --- | --- | --- |
| `SKD` | Surat Keterangan Domisili | keperluan; alamat domisili (default alamat profil); lama menetap (tahun) | KTP & KK pemohon |
| `SKTM` | Surat Keterangan Tidak Mampu | keperluan; penghasilan bulanan (Rp); jumlah tanggungan; status pekerjaan | KTP & KK pemohon; keterangan penghasilan |
| `SKU` | Surat Keterangan Usaha | nama usaha; jenis usaha; alamat usaha; lama usaha (tahun); jumlah karyawan | KTP & KK pemohon; keterangan usaha |
| `SPN` | Surat Pengantar Nikah | nama calon pasangan; NIK calon; alamat calon; tanggal rencana akad; tempat akad | KTP & KK pemohon; data calon pasangan |
| `SKL` | Surat Keterangan Kelahiran | nama anak; jenis kelamin; tanggal lahir; tempat lahir; nama ayah; nama ibu | KTP & KK orang tua; keterangan lahir |
| `SKCK` | Surat Pengantar SKCK | keperluan; instansi tujuan | KTP & KK pemohon; persyaratan kepolisian |

**Aturan produk**
- Data pemohon (nama, NIK, alamat, RT/RW) otomatis dari profil dan tidak dapat diedit di formulir; field tambahan divalidasi sesuai jenis (wajib, panjang, tanggal tidak di masa depan untuk kejadian lahir, rentang penghasilan ≥ 0, dsb.).
- **Persyaratan** ditampilkan sebagai daftar periksa; v1 **tidak** menyediakan unggah dokumen untuk surat (foto hanya untuk pengaduan). Warga mencentang konfirmasi ketersediaan dokumen; admin memverifikasi saat tahapnya.
- Semua field wajib diisi sebelum kirim; pesan kesalahan per field + ringkasan kesalahan; data tersimpan di Supabase dan langsung tampil di antrean Admin RT.
- Halaman detail Warga menampilkan: status, linimasa/audit trail (termasuk catatan admin), indikator SLA, `kode_resi`, tombol Kirim Revisi/Batalkan saat diizinkan.
- **Penerbitan setelah Admin Pusat Setujui:** status `disetujui`; sistem dalam transaksi yang sama membuat **nomor surat** (`DS-SM/{KODE}/{TAHUN}/{URUT 4 digit}`, urut per jenis per tahun, contoh `DS-SM/SKD/2026/0001`), **kode verifikasi** unik (`VRF-XXXX-XXXX`, alfanumerik kapital), dan `tanggal_terbit`.
- **Surat siap cetak:** halaman cetak A4 berkop Desa Sumbermakmur berisi nomor, isi surat sesuai template jenis, data pemohon, tanggal, penanda tangan (Admin Pusat/Kepala Desa Sumbermakmur — nama fiktif ter-seed), QR code, kode verifikasi, dan penanda "Contoh Dokumen Simulasi LADESA". Tombol **Cetak / Simpan PDF** memakai `window.print()` dengan CSS `@media print`; tidak ada generator PDF server.
- **QR verifikasi** berisi URL `${PUBLIC_BASE_URL}/verifikasi/{kode_verifikasi}`.
- Nomor surat dan kode verifikasi yang sudah terbit tidak pernah berubah. Jika pembuatan gagal, seluruh transaksi approval dibatalkan atomik.
- Daftar surat untuk admin menampilkan filter status, jenis surat, rentang tanggal, pencarian nama/kode resi, dan kode verifikasi.

**Halaman verifikasi publik (`/verifikasi/:kode`)**
- Menampilkan: status keabsahan ("Surat terverifikasi sebagai dokumen simulasi LADESA"), jenis surat, nomor surat, tanggal terbit, desa, dan **nama pemohon disamarkan** (mis. `B*** S******`).
- **Tidak menampilkan:** NIK, alamat, field formulir, catatan admin, atau data kontak.
- Kode tidak ditemukan → pesan jelas "Kode verifikasi tidak ditemukan" tanpa membocorkan data lain.

**Kasus tepi:** pengajuan sudah final tidak bisa direvisi/dibatalkan; revisi dari Pusat kembali ke antrean Pusat setelah dikirim; surat yang sudah terbit tetap dapat diverifikasi meskipun warga membatalkan pengajuan lain; kode verifikasi tidak dapat dipakai untuk mengakses data mentah tabel.

### 2.6 Modul 2 — Pengaduan Warga

**Tujuan:** warga menyampaikan keluhan/aspirasi terkait desa; Admin RT, RW, dan Pusat menanggapi dan menindaklanjuti secara berjenjang; publik hanya melihat rekap tanpa identitas.

**Formulir pengaduan**
- Kategori (pilihan): Infrastruktur; Kebersihan & Lingkungan; Pelayanan Publik; Keamanan & Ketertiban; Sosial & Kesejahteraan; Lainnya.
- Judul (5–100 karakter), deskripsi (20–2000 karakter), patokan lokasi (opsional, maks 200 karakter; RT/RW otomatis dari profil), dan **foto opsional** (JPG/PNG/WebP, maks 2 MB) yang diunggah ke Supabase Storage.
- Warga tidak dapat mengubah isi setelah kirim kecuali melalui jalur revisi yang diminta admin.

**Alur & tanggapan**
- Status mengikuti mesin bersama: `menunggu_rt` → `menunggu_rw` → `menunggu_pusat` → `selesai` (via Setujui) atau `revisi`/`ditolak`/`dibatalkan`.
- **Tanggapan wajib di setiap tahap**: Setujui, Minta Revisi, dan Tolak semuanya memerlukan catatan tanggapan (min 10 karakter). Tanggapan tersimpan di audit trail dan terlihat oleh warga pada linimasa.
- Saat Admin Pusat menyetujui, status menjadi `selesai` dan catatan penyelesaian tampil sebagai tanggapan akhir.
- Foto tampil di detail untuk admin berwenang dan warga pemilik; tidak pernah tampil di area publik.

**Kasus tepi:** gagal unggah foto → pengajuan tidak terkirim, tampil pesan kesalahan dan opsi coba lagi; foto melebihi batas/format salah ditolak sebelum dikirim; aduan tanpa foto valid; warga dapat membatalkan selama belum final.

**Tampilan publik terkait pengaduan:** hanya agregat (jumlah aduan per kategori dan jumlah selesai) pada statistik layanan; tidak ada daftar/isi pengaduan perorangan.

### 2.7 Modul 3 — Bantuan Sosial (Bansos)

**Tujuan:** Admin Pusat membuka program bantuan; warga mendaftar; Admin RT dan RW memverifikasi kelayakan; Admin Pusat memutuskan penerima; penyaluran dicatat sampai selesai.

**Master program (dikelola Admin Pusat)**
- Field: nama program; kategori (`Sembako`, `Pendidikan`, `Kesehatan`, `Bencana/Darurat`, `Lainnya`); deskripsi; daftar syarat (teks); kuota (bilangan bulat ≥ 1); tanggal mulai & selesai periode; status buka/tutup.
- Admin Pusat dapat membuat program baru, mengubah data program selama **belum ada pendaftaran**, serta membuka/menutup pendaftaran. Program yang sudah memiliki pendaftaran tidak dapat dihapus.
- Program tampil di portal publik (`/bansos`) lengkap dengan status, periode, kuota terisi/total, dan syarat.

**Pendaftaran warga**
- Hanya untuk program berstatus **buka** dan tanggal hari ini dalam periode; di luar itu tombol daftar nonaktif dengan penjelasan.
- Formulir: alasan/kebutuhan (wajib, 20–1000 karakter); penghasilan bulanan (Rp ≥ 0); jumlah tanggungan (≥ 0); kondisi khusus (opsional). Identitas & alamat dari profil.
- Warga dapat mendaftar lebih dari satu program yang berbeda; tidak dapat mendaftar dua kali pada program yang sama (validasi + batasan unik `(program_id, warga_id)`).
- Status mengikuti mesin bersama + status sukses lanjutan: `menunggu_rt` → `menunggu_rw` → `menunggu_pusat` → `disetujui` (penerima) → `tersalurkan` (penyaluran dicatat Admin Pusat) atau `ditolak`/`revisi`/`dibatalkan`.
- **Admin RT** memverifikasi data & kelayakan di wilayahnya; **Admin RW** memverifikasi ulang; **Admin Pusat** memutuskan di tahap akhir.

**Aturan kuota & penyaluran**
- Kuota dihitung dari jumlah pendaftaran berstatus `disetujui` + `tersalurkan` pada program tersebut.
- Saat Admin Pusat hendak menyetujui dan kuota sudah penuh, aksi ditolak dengan pesan "Kuota program sudah terpenuhi"; Admin Pusat dapat memilih Tolak atau Minta Revisi (tidak ada daftar tunggu di v1).
- Penetapan penerima dan pengecekan kuota dilakukan atomik dalam RPC agar dua keputusan bersamaan tidak melampaui kuota.
- `disetujui` → `tersalurkan` dilakukan Admin Pusat dengan tanggal penyaluran (wajib, tidak di masa depan) dan catatan (opsional).
- Jika pendaftaran ditutup atau periode berakhir, pendaftaran baru ditolak, tetapi pendaftaran yang sudah masuk tetap dapat diproses sampai selesai.
- Jika warga mengirim revisi setelah diminta, status kembali ke tahap peminta (`return_stage`) dengan tenggat SLA baru.
- Keputusan `ditolak` bersifat final; warga dapat mendaftar lagi hanya jika ada program baru (bukan pendaftaran ulang program yang sama).

**Tampilan:** daftar program + status kuota di area warga; halaman detail pendaftaran menampilkan linimasa/tanggapan dan status; Admin Pusat melihat daftar pendaftar per program dengan filter status dan ringkasan kuota.

### 2.8 Modul 4 — Peminjaman Aset Desa

**Tujuan:** warga mengajukan peminjaman aset desa dari katalog; sistem memeriksa ketersediaan; persetujuan berjenjang; siklus peminjaman dan pengembalian tercatat.

**Master katalog aset (dikelola Admin Pusat)**
- Field: nama aset; kategori (`Tenda & Perlengkapan Acara`, `Furnitur`, `Elektronik & Sound System`, `Alat Masak`, `Alat Olahraga`, `Lainnya`); deskripsi; stok total (≥ 0); kondisi (`Baik`, `Rusak ringan`, `Rusak berat` — catatan kondisi aset); aktif/nonaktif untuk dipinjam.
- Admin Pusat dapat menambah dan mengubah aset; aset dengan stok 0 atau nonaktif tidak dapat diajukan. Penghapusan permanen tidak disediakan di v1 (gunakan nonaktif) agar riwayat peminjaman tetap utuh.
- Katalog aset tampil di portal publik (`/aset`) dengan nama, kategori, deskripsi, stok total, dan kondisi; tanpa data peminjam.

**Pengajuan peminjaman**
- Warga memilih aset dari katalog (hanya aktif & stok > 0), mengisi jumlah (1..stok total), tanggal mulai, tanggal selesai (≥ tanggal mulai; tidak boleh tanggal yang sudah lewat), dan keperluan (10–500 karakter).
- **Cek ketersediaan otomatis:** stok tersedia untuk rentang tanggal = `stok_total` − total `jumlah` peminjaman berstatus `disetujui` atau `dipinjam` pada aset yang sama dengan rentang tanggal beririsan (`tanggal_mulai <= diminta_selesai AND tanggal_selesai >= diminta_mulai`). Jika jumlah diminta melebihi stok tersedia, formulir menampilkan jumlah tersedia dan pengajuan tidak dapat dikirim.
- Ketersediaan ditampilkan secara real-time di formulir setelah memilih aset dan tanggal.
- Status mengikuti mesin bersama + siklus: `menunggu_rt` → `menunggu_rw` → `menunggu_pusat` → `disetujui` → `dipinjam` → `dikembalikan`, atau `ditolak`/`revisi`/`dibatalkan`.
- Admin RT memberi rekomendasi (Setujui/Minta Revisi/Tolak), Admin RW memverifikasi, Admin Pusat menyetujui.
- **Validasi ulang saat approval akhir:** sebelum Admin Pusat menyetujui, sistem menghitung ulang ketersediaan untuk rentang tanggal. Jika sudah tidak cukup (karena disetujui pengajuan lain), aksi Setujui ditolak dengan pesan jumlah tersedia; Admin Pusat dapat Minta Revisi atau Tolak.
- **Siklus setelah disetujui:**
  - `disetujui` → `dipinjam`: ditandai Admin Pusat saat aset diserahkan (tanggal ambil aktual tercatat otomatis).
  - `dipinjam` → `dikembalikan`: ditandai Admin Pusat; **catatan kondisi saat kembali wajib** (min 5 karakter, maks 500). Tanggal kembali tercatat otomatis.
  - Peminjaman berstatus `dipinjam` yang melewati `tanggal_selesai` ditandai **"Terlambat dikembalikan"** pada daftar admin (indikator berbasis tanggal, bukan status baru).
- Peminjaman yang sudah `dibatalkan`/`ditolak` tidak mengunci stok; peminjaman `dikembalikan` tidak lagi mengunci stok (tetapi riwayat tetap).

**Kasus tepi:** dua pengajuan bersamaan untuk stok terbatas → dicek ulang secara atomik saat approval akhir; tanggal mulai = tanggal selesai diperbolehkan (peminjaman satu hari); aset berubah nonaktif setelah pengajuan dibuat → Admin Pusat dapat Minta Revisi/Tolak dengan catatan; warga tidak dapat mengubah tanggal/jumlah setelah kirim kecuali melalui revisi.

### 2.9 Portal Publik & Transparansi

- **Beranda publik** dapat diakses tanpa login dan memuat: identitas Desa Sumbermakmur, ringkasan 4 layanan, statistik agregat, program bansos yang dibuka/ditutup, dan katalog aset.
- **Statistik layanan publik** (agregat, tanpa data pribadi):
  - total pengajuan per modul dan total keseluruhan;
  - jumlah pengajuan berstatus final sukses per modul;
  - rata-rata waktu proses (jam) untuk pengajuan yang sudah mencapai keputusan akhir (lihat rumus 2.10);
  - tingkat persetujuan (%) = `(disetujui/selesai/tersalurkan/dikembalikan + disetujui yang belum selesai siklus) / (final sukses + ditolak)` × 100% (lihat definisi baku 2.10);
  - jumlah pengaduan per kategori dan jumlah yang selesai.
  - Data tidak pernah menampilkan nama, NIK, alamat, foto, atau isi pengaduan.
- **Verifikasi surat** (`/verifikasi`): input kode `VRF-XXXX-XXXX`; hasil sesuai 2.5 (nama disamarkan, tanpa NIK/alamat).
- **Lacak pengajuan** (`/lacak`): input kode resi (`LDS-{SRT|ADU|BNS|ASET}-{YYMM}-{6 alfanumerik}`); hasil: jenis layanan, status saat ini, dan linimasa tahap (tahap, status, waktu) **tanpa** nama, NIK, alamat, catatan internal, atau pelaku. Kode tidak ditemukan → pesan netral tanpa membocorkan apakah kode pernah ada.
- Halaman publik juga menautkan ke `/masuk` untuk warga yang ingin mengajukan layanan.

### 2.10 SLA, Audit Trail, dan Dasbor Analitik

**SLA per tahap**
- Durasi target bawaan: **Admin RT 24 jam**, **Admin RW 24 jam**, **Admin Pusat 48 jam** (jam kalender).
- Tenggat tahap = `stage_entered_at` + durasi tahap. Waktu berjalan hanya saat status `menunggu_rt`/`menunggu_rw`/`menunggu_pusat`; **dijeda saat `revisi`** dan berhenti saat status final. Saat warga mengirim revisi, tahap tujuan dimulai dengan `stage_entered_at = waktu kirim revisi` (tenggat baru).
- Indikator (ikon + teks, bukan warna saja):
  - **Tepat waktu**: waktu berjalan ≤ 75% durasi tahap.
  - **Mendekati tenggat**: 75% < waktu berjalan ≤ 100%.
  - **Terlambat**: waktu berjalan > 100%.
- Untuk pengajuan yang sudah melewati sebuah tahap, status SLA tahap tersebut dinilai dari waktu aksi terhadap tenggat saat tahap itu selesai (tepat waktu/mendekati/terlambat) dan ditampilkan pada linimasa.
- Badge SLA tampil pada kartu antrean, daftar pengajuan warga, dan detail pengajuan.

**Audit trail**
- Mencatat minimal: `id`, `jenis_layanan`, `pengajuan_id`, `actor_id` (null untuk aksi sistem), `actor_peran`, `actor_nama` (snapshot), `aksi` (mis. `diajukan`, `disetujui_rt`, `minta_revisi`, `revisi_dikirim`, `ditolak`, `dibatalkan`, `surat_terbit`, `ditandai_dipinjam`, `dikembalikan`, `penyaluran_dicatat`), `tahap`, `catatan`, `created_at`.
- Bersifat **insert-only**: tidak ada kebijakan UPDATE/DELETE untuk pengguna; penulisan hanya lewat RPC transisi (definer) yang memeriksa hak akses; tidak dapat disunting dari UI.
- Terlihat oleh warga pemilik (linimasa + catatan) dan admin sesuai wilayah; publik hanya menerima proyeksi tahap tanpa pelaku/catatan melalui fungsi pelacakan.
- Urutan linimasa: kronologis naik, terbaru disorot; waktu ditampilkan WIB.

**Dasbor Admin RT/RW (lingkup wilayah)**
- Kartu: Menunggu Tindakan Saya (jumlah per modul), Mendekati Tenggat, Terlambat, Selesai (30 hari terakhir; definisi selesai = mencapai final sukses modul).
- Daftar antrean gabungan/filter per modul, urut tenggat terdekat; indikasi SLA.
- Ringkasan per modul: jumlah menunggu, diproses, selesai.

**Dasbor Admin Pusat (semua wilayah)**
- Kartu KPI: total pengajuan per modul & total; jumlah menunggu tahap Pusat; jumlah terlambat aktif; jumlah selesai; rata-rata waktu proses (jam); tingkat persetujuan (%).
- **Beban kerja per RT/RW:** jumlah pengajuan yang pernah/sedang ditangani, jumlah menunggu tahap tersebut, rata-rata waktu respons tahap tersebut (dari `stage_entered_at` sampai aksi admin, untuk tahap yang sudah selesai).
- **Rata-rata waktu proses:** rata-rata `(waktu keputusan akhir − waktu diajukan)` dalam jam untuk pengajuan yang sudah memiliki keputusan akhir (`disetujui`/`selesai` atau `ditolak`); `dibatalkan` tidak dihitung. Waktu keputusan akhir adalah saat pengajuan **pertama kali** mencapai `disetujui`/`selesai` atau `ditolak` — bukan waktu status siklus lanjutan (`tersalurkan`, `dipinjam`, `dikembalikan`).
- **Tingkat persetujuan:** `jumlah final sukses / (jumlah final sukses + jumlah ditolak) × 100%`; `dibatalkan` dan pengajuan yang masih berjalan tidak dihitung. **Final sukses** mencakup status saat ini: surat `disetujui`; pengaduan `selesai`; bansos `disetujui`/`tersalurkan`; aset `disetujui`/`dipinjam`/`dikembalikan`.
- Grafik: distribusi status per modul (bar) dan tren pengajuan 30 hari terakhir (line) atau komposisi beban kerja per RT/RW (bar).
- Daftar pengajuan terlambat aktif (lintas modul) dan aktivitas terbaru (audit trail ringkas).
- Semua angka dihitung dari data terkini di Supabase (tidak ada angka hardcode di frontend selain konfigurasi SLA/status).

**Format & label:** angka besar dengan pemisah ribuan Indonesia; waktu WIB; persentase 1 desimal; jam ditampilkan mis. "36 jam" atau "1 hari 12 jam" pada tampilan ringkas.

### 2.11 Use Cases

#### UC-1: Warga mengajukan surat hingga terbit dan diverifikasi
- **Persona:** Warga; Admin RT; Admin RW; Admin Pusat; publik.
- **Trigger:** Warga membutuhkan surat keterangan (mis. Surat Keterangan Domisili).
- **Langkah:**
  1. Warga login (atau memakai tombol masuk cepat demo), membuka `/app/surat/baru`, memilih jenis surat.
  2. Mengisi field tambahan dan mencentang konfirmasi persyaratan; mengirim. Validasi mencegah field kosong/tidak valid.
  3. Sistem membuat pengajuan `menunggu_rt`, kode resi `LDS-SRT-YYMM-XXXXXX`, dan audit `diajukan`. Warga melihat detail + badge SLA.
  4. Admin RT membuka antrean, memeriksa data, klik **Setujui** → `menunggu_rw` + audit `disetujui_rt`.
  5. Admin RW klik **Setujui** (atau **Minta Revisi** dengan catatan) → `menunggu_pusat` / `revisi`.
  6. Admin Pusat klik **Setujui** → status `disetujui`; sistem membuat nomor surat, kode verifikasi, tanggal terbit, dan audit `surat_terbit`.
  7. Warga membuka surat, mencetak/menyimpan PDF; publik/QR memindai dan membuka `/verifikasi/{kode}`.
- **Success:** surat bernomor tampil, dapat dicetak, dan lolos verifikasi publik tanpa membuka NIK/alamat; linimasa lengkap.
- **Edge cases:** Admin RW minta revisi → warga memperbaiki field → pengajuan kembali ke `menunggu_rw`; Admin RT menolak → status final `ditolak` dengan alasan; warga membatalkan saat `menunggu_rw`; kode verifikasi salah/tidak ada → pesan netral; dua approval bersamaan → nomor surat tetap unik (constraint).

#### UC-2: Warga menyampaikan pengaduan dan menindaklanjuti tanggapan
- **Persona:** Warga; Admin RT; Admin RW; Admin Pusat.
- **Trigger:** Warga menemukan masalah (mis. jalan rusak, pelayanan lambat).
- **Langkah:**
  1. Warga mengisi formulir pengaduan (kategori, judul, deskripsi, lokasi opsional, foto opsional) dan mengirim.
  2. Sistem menyimpan foto (bila ada) ke Storage, membuat pengajuan `menunggu_rt` + audit.
  3. Admin RT memberi **tanggapan wajib** dan klik Setujui (meneruskan) / Minta Revisi / Tolak.
  4. Admin RW memberi tanggapan dan meneruskan ke Pusat atau meminta revisi/menolak.
  5. Admin Pusat memberi tanggapan penyelesaian dan klik Setujui → status `selesai`.
  6. Warga melihat seluruh tanggapan pada linimasa; publik hanya melihat statistik kategori.
- **Success:** pengaduan selesai dengan jejak tanggapan tiap tahap; tidak ada identitas pelapor di area publik.
- **Edge cases:** unggah foto gagal → tidak ada data setengah tersimpan, tampil pesan; foto > 2 MB/format salah → validasi sebelum unggah; tanggapan kosong → tombol aksi nonaktif/validasi; revisi dikirim → kembali ke tahap peminta; warga membatalkan.

#### UC-3: Program bantuan sosial dari pembuatan hingga penyaluran
- **Persona:** Admin Pusat; Warga; Admin RT; Admin RW.
- **Trigger:** Admin Pusat membuka program bansos baru.
- **Langkah:**
  1. Admin Pusat membuat program (nama, kategori, syarat, kuota, periode) dan membukanya; program tampil di `/bansos`.
  2. Warga membuka program, mengisi formulir pendaftaran, mengirim → `menunggu_rt` + audit + kode resi `LDS-BNS-...`.
  3. Admin RT memverifikasi kelayakan → Setujui/Minta Revisi/Tolak; Admin RW melakukan verifikasi yang sama.
  4. Admin Pusat memutuskan: jika kuota masih tersedia → Setujui (`disetujui`); jika penuh → aksi Setujui ditolak dengan pesan kuota.
  5. Admin Pusat mencatat penyaluran (tanggal + catatan) → `tersalurkan`; warga melihat status akhir.
- **Success:** penerima ditetapkan dengan kuota tidak terlampaui dan status penyaluran tercatat.
- **Edge cases:** program ditutup/periode berakhir saat warga membuka formulir → pendaftaran baru ditolak dengan penjelasan; pendaftaran ganda program sama → ditolak; dua approval Pusat bersamaan → kuota tetap terjaga; revisi → kembali ke tahap peminta; program sudah punya pendaftaran → data inti tidak dapat diubah.

#### UC-4: Peminjaman aset dari pengajuan hingga pengembalian
- **Persona:** Warga; Admin RT; Admin RW; Admin Pusat.
- **Trigger:** Warga membutuhkan aset desa (mis. tenda untuk acara).
- **Langkah:**
  1. Warga memilih aset, tanggal mulai/selesai, jumlah, menulis keperluan; sistem menampilkan ketersediaan rentang tanggal; kirim → `menunggu_rt`, kode resi `LDS-ASET-...`.
  2. Admin RT dan Admin RW menyetujui/meminta revisi/menolak sesuai tahap.
  3. Admin Pusat memeriksa ulang ketersediaan; Setujui → `disetujui` (stok terkunci untuk rentang tanggal).
  4. Saat aset diserahkan, Admin Pusat menandai `dipinjam`.
  5. Saat dikembalikan, Admin Pusat menandai `dikembalikan` dengan catatan kondisi wajib.
- **Success:** siklus peminjaman dan pengembalian tercatat; stok tidak pernah dialokasikan melebihi stok total.
- **Edge cases:** stok tidak cukup saat mengisi formulir → pengajuan tidak terkirim; stok tidak cukup saat approval akhir → Setujui ditolak dengan jumlah tersedia; tanggal mulai lewat → validasi; aset dinonaktifkan setelah pengajuan → revisi/tolak; pengembalian tanpa catatan kondisi → ditolak validasi; lewat tanggal selesai → badge "Terlambat dikembalikan".

#### UC-5: Publik/juri memverifikasi surat dan melacak pengajuan
- **Persona:** Publik, juri, atau warga tanpa login.
- **Trigger:** Memindai QR surat atau membuka `/verifikasi`, atau membuka `/lacak`.
- **Langkah:**
  1. Pengguna memindai QR → URL verifikasi dengan kode, atau mengetik kode `VRF-XXXX-XXXX`.
  2. Halaman menampilkan keabsahan, jenis, nomor, tanggal terbit, desa, nama disamarkan.
  3. Untuk pelacakan, pengguna mengetik kode resi; halaman menampilkan jenis layanan, status saat ini, dan linimasa tahap tanpa identitas.
- **Success:** informasi terverifikasi tampil tanpa login dan tanpa data sensitif.
- **Edge cases:** kode tidak ditemukan → pesan netral; kode resi modul tidak cocok format → validasi input; pengguna mencoba mengakses tabel langsung tanpa login → ditolak RLS; kode valid tetapi pengajuan dibatalkan → status `dibatalkan` tampil pada pelacakan (tanpa data pribadi).

#### UC-6: Admin memproses antrean dan memantau SLA
- **Persona:** Admin RT; Admin RW; Admin Pusat.
- **Trigger:** Admin login dan membuka dasbor/antrean.
- **Langkah:**
  1. Admin RT/RW melihat hanya pengajuan wilayahnya, diurutkan berdasarkan tenggat; badge SLA dan jumlah tugas.
  2. Admin membuka detail, membaca data & audit trail, lalu Setujui / Minta Revisi / Tolak dengan catatan.
  3. Admin Pusat membuka `/pusat`: melihat KPI, beban kerja per RT/RW, rata-rata waktu proses, tingkat persetujuan, daftar terlambat aktif, dan aktivitas terbaru.
  4. Admin Pusat memakai tautan cepat untuk menuju pengajuan terlambat atau tahap Pusat.
- **Success:** setiap pengajuan mendapat aksi pada tahapnya; keterlambatan terlihat dan dapat ditindaklanjuti; data dasbor konsisten dengan daftar.
- **Edge cases:** admin mencoba membuka pengajuan di luar wilayahnya → halaman "Akses ditolak"/tidak ditemukan tanpa data; data berubah di tab lain → tampilan memuat ulang data terkini setelah aksi; aksi ganda (double click) → tombol nonaktif saat proses, RPC menolak transisi dari status yang sudah berubah; sesi kedaluwarsa → diarahkan ke login.

### 2.12 User Stories & Acceptance Criteria

Setiap kriteria di bawah adalah definisi **Done** yang dapat diuji.

#### Autentikasi & akses

**US-01 — Masuk sebagai akun demo**
- *Sebagai* pengguna/juri, *saya ingin* masuk dengan email+password atau tombol masuk cepat, *agar* saya dapat mencoba peran yang berbeda tanpa kesulitan.
- **AC:**
  - Halaman `/masuk` menampilkan form email+password dengan validasi (email valid, password wajib) dan tombol masuk cepat untuk Warga, Admin RT 001, Admin RW 01, Admin Pusat.
  - Login berhasil mengarahkan ke beranda sesuai peran (Warga `/app`, Admin RT/RW `/admin`, Admin Pusat `/pusat`) dan menampilkan nama + peran + wilayah.
  - Kredensial salah menampilkan pesan "Email atau kata sandi tidak sesuai" tanpa membedakan mana yang salah; tombol nonaktif saat proses.
  - Tersedia tombol keluar; setelah keluar, rute terlindungi mengarahkan kembali ke `/masuk`; sesi bertahan setelah halaman dimuat ulang.

**US-02 — Isolasi data berdasarkan peran dan wilayah**
- *Sebagai* pemilik data, *saya ingin* data saya hanya dapat diakses pihak berwenang, *agar* privasi warga terjaga.
- **AC:**
  - Warga hanya melihat pengajuan miliknya (`warga_id = auth.uid()`); membuka ID milik warga lain melalui URL langsung tidak menampilkan data apa pun (RLS menolak).
  - Admin RT hanya dapat membaca/memproses pengajuan dengan RT = RT-nya; Admin RW hanya RW-nya; Admin Pusat semua.
  - Query langsung ke Supabase dengan token Warga/Admin RT terhadap data di luar scope mengembalikan 0 baris atau error; tidak ada kebocoran lewat join/view/RPC.
  - Anon key tanpa login tidak dapat membaca tabel pengguna/pengajuan/audit; hanya dapat memanggil RPC/statistik publik yang mengembalikan proyeksi terbatas (diuji di 4.11).

#### Mesin persetujuan & transparansi

**US-03 — Melihat status, linimasa, dan SLA pengajuan**
- *Sebagai* Warga, *saya ingin* melihat posisi pengajuan, riwayat tindakan, dan sisa tenggat, *agar* saya tahu harus menunggu atau memperbaiki apa.
- **AC:**
  - Detail pengajuan menampilkan status berlabel, tahap saat ini, linimasa kronologis (aksi, pelaku/peran, waktu WIB, catatan), dan badge SLA (Tepat waktu / Mendekati tenggat / Terlambat) dengan ikon + teks.
  - Tenggat dihitung dari `stage_entered_at` + durasi tahap (RT 24 jam, RW 24 jam, Pusat 48 jam); saat `revisi` tidak ada tenggat berjalan dan tampil "Menunggu perbaikan warga".
  - Setelah warga mengirim revisi, tahap tujuan dimulai dengan tenggat baru; linimasa tetap memuat riwayat sebelumnya.
  - Tidak ada ketergantungan pada warna saja untuk menyampaikan status/SLA (selalu ada teks/ikon).

**US-04 — Admin memproses pengajuan dengan Setujui / Minta Revisi / Tolak**
- *Sebagai* Admin (RT/RW/Pusat), *saya ingin* mengambil keputusan pada tahap saya disertai catatan, *agar* setiap keputusan terdokumentasi.
- **AC:**
  - Panel aksi hanya muncul untuk admin dengan peran+wilayah yang berhak dan hanya saat status = tahapnya.
  - Setujui memindahkan ke tahap berikutnya/status final sukses sesuai modul; Minta Revisi dan Tolak mewajibkan catatan 10–500 karakter dan menolak submit bila kosong.
  - Setiap aksi menulis audit trail (pelaku, peran, waktu, aksi, tahap, catatan) dalam transaksi yang sama dan langsung tampil di linimasa.
  - Klik ganda atau aksi pada pengajuan yang sudah berubah status ditolak dengan pesan yang jelas (tidak ada transisi ganda/duplikasi nomor surat).
  - Warga dapat membatalkan pengajuan sebelum keputusan akhir; setelah final, tombol batalkan tidak tersedia dan RPC menolaknya.

**US-05 — Audit trail tidak dapat dimanipulasi**
- *Sebagai* Admin Pusat/penguji, *saya ingin* riwayat tindakan bersifat permanen, *agar* akuntabilitas terjaga.
- **AC:**
  - Tidak ada kebijakan/endpoint UPDATE atau DELETE pada `audit_log` untuk peran aplikasi mana pun; percobaan langsung ditolak.
  - Penambahan audit hanya terjadi lewat RPC transisi yang tervalidasi; aksi yang gagal validasi tidak menyisakan baris audit.
  - Audit trail memuat seluruh transisi status dari data seed dan transaksi baru.

#### Modul Surat

**US-06 — Mengajukan surat dengan formulir sesuai jenis**
- *Sebagai* Warga, *saya ingin* mengisi formulir yang sesuai jenis surat, *agar* pengajuan saya lengkap sejak awal.
- **AC:**
  - Tersedia 6 jenis surat (SKD, SKTM, SKU, SPN, SKL, SKCK) dengan field tambahan & daftar persyaratan sesuai tabel 2.5.
  - Field wajib divalidasi (kosong, tipe, rentang); error tampil inline dan pada ringkasan; fokus berpindah ke kesalahan pertama; `aria-live` mengumumkan error.
  - Data pemohon terisi otomatis dari profil dan tidak dapat diubah di formulir; pengajuan tersimpan sebagai `menunggu_rt` dengan kode resi unik.
  - Formulir tidak dapat terkirim ganda saat proses; kegagalan jaringan menampilkan pesan dan data isian tetap ada untuk dicoba lagi.

**US-07 — Surat terbit otomatis dengan nomor, siap cetak, dan QR**
- *Sebagai* Admin Pusat, *saya ingin* persetujuan akhir menerbitkan nomor surat dan dokumen siap cetak, *agar* surat sah tanpa proses manual.
- **AC:**
  - Hanya aksi Setujui Admin Pusat yang mengubah status menjadi `disetujui` dan membuat nomor surat format `DS-SM/{KODE}/{TAHUN}/{URUT 4 digit}`, unik per jenis per tahun, serta kode verifikasi unik `VRF-XXXX-XXXX` dan tanggal terbit.
  - Nomor surat tidak pernah berubah setelah terbit; constraint unik mencegah duplikasi (diuji dengan approval bersamaan/berurutan).
  - Halaman cetak A4 memuat kop desa, nomor, isi sesuai jenis, identitas pemohon, tanggal, penanda tangan, QR, kode verifikasi, dan penanda simulasi; `window.print()` menghasilkan PDF yang terbaca tanpa memotong konten.
  - Warga pemilik dapat membuka halaman cetak dari detail pengajuan setelah status `disetujui`.

**US-08 — Verifikasi keabsahan surat tanpa membuka data sensitif**
- *Sebagai* publik/juri, *saya ingin* memverifikasi surat melalui QR/kode, *agar* saya yakin surat terdaftar tanpa melihat data pribadi.
- **AC:**
  - `/verifikasi/:kode` (dari QR) dan input manual di `/verifikasi` menampilkan keabsahan, jenis surat, nomor, tanggal terbit, desa, dan nama pemohon disamarkan.
  - Respons halaman/RPC tidak memuat NIK, alamat, field formulir, catatan admin, email, atau data kontak; diuji pada respons jaringan.
  - Kode tidak ditemukan menampilkan pesan netral; input tidak valid mendapat validasi format.

#### Modul Pengaduan

**US-09 — Mengirim pengaduan dengan foto opsional**
- *Sebagai* Warga, *saya ingin* mengirim pengaduan lengkap dengan bukti foto, *agar* masalah dapat ditindaklanjuti.
- **AC:**
  - Formulir memuat kategori (6 pilihan), judul 5–100 karakter, deskripsi 20–2000 karakter, patokan lokasi opsional, dan unggah foto opsional (JPG/PNG/WebP ≤ 2 MB) dengan pratinjau dan tombol hapus.
  - Validasi menolak file salah format/terlalu besar sebelum diunggah; kegagalan unggah tidak membuat pengajuan setengah tersimpan dan menampilkan opsi coba lagi.
  - Pengajuan tersimpan `menunggu_rt` dengan kode resi `LDS-ADU-...`; foto hanya dapat diakses warga pemilik dan admin berwenang (bukan URL publik permanen).
  - Pengajuan tanpa foto tetap dapat dikirim.

**US-10 — Tanggapan berjenjang dan penyelesaian pengaduan**
- *Sebagai* Warga/Admin, *saya ingin* setiap tahap memberi tanggapan yang tercatat, *agar* tindak lanjut tidak hilang dan warga tahu perkembangannya.
- **AC:**
  - Setujui, Minta Revisi, dan Tolak pada modul pengaduan mewajibkan catatan tanggapan 10–500 karakter; tombol nonaktif/validasi menolak bila kosong.
  - Status mengikuti alur `menunggu_rt` → `menunggu_rw` → `menunggu_pusat` → `selesai`; tanggapan tampil di linimasa warga dan detail admin wilayah.
  - Publik tidak dapat melihat daftar/isi pengaduan perorangan; hanya statistik agregat per kategori dan jumlah selesai.

#### Modul Bantuan Sosial

**US-11 — Mengelola program bansos**
- *Sebagai* Admin Pusat, *saya ingin* membuat, membuka/menutup, dan memantau program bansos, *agar* penyaluran terarah dan transparan.
- **AC:**
  - Formulir program memuat nama, kategori, deskripsi, syarat, kuota ≥ 1, periode mulai/selesai (selesai ≥ mulai), status buka/tutup; validasi menolak data tidak valid.
  - Program dapat diubah saat belum ada pendaftaran; setelah ada pendaftaran, data inti terkunci dan hanya status buka/tutup yang dapat diubah; program tidak dapat dihapus.
  - Daftar program Admin Pusat menampilkan kuota terisi/total dan jumlah pendaftar per status.
  - Program dengan status buka & dalam periode tampil di `/bansos` dan dapat dipilih warga; sebaliknya tampil nonaktif dengan penjelasan.

**US-12 — Mendaftar program bansos**
- *Sebagai* Warga, *saya ingin* mendaftar program yang saya butuhkan, *agar* saya dapat dipertimbangkan sebagai penerima.
- **AC:**
  - Formulir pendaftaran hanya dapat dikirim untuk program buka dalam periode; field alasan (20–1000), penghasilan ≥ 0, tanggungan ≥ 0 tervalidasi; identitas dari profil.
  - Pendaftaran ganda pada program yang sama ditolak (UI + unique constraint); pendaftaran tersimpan `menunggu_rt` dengan kode resi `LDS-BNS-...`.
  - Warga melihat status, linimasa, catatan, dan SLA pada detail pendaftaran; dapat membatalkan sebelum final dan mengirim revisi bila diminta.

**US-13 — Verifikasi kelayakan, keputusan, kuota, dan penyaluran**
- *Sebagai* Admin RT/RW/Pusat, *saya ingin* memverifikasi kelayakan dan menetapkan penerima tanpa melampaui kuota, *agar* bansos tepat sasaran dan tercatat.
- **AC:**
  - Admin RT/RW memproses hanya pendaftaran di wilayahnya dan hanya pada tahapnya; Admin Pusat memutuskan tahap akhir.
  - Approval Pusat saat kuota (`disetujui` + `tersalurkan`) sudah penuh ditolak dengan pesan "Kuota program sudah terpenuhi"; kuota tidak pernah terlampaui pada uji dua permintaan bersamaan.
  - Status `disetujui` → `tersalurkan` hanya oleh Admin Pusat dengan tanggal penyaluran wajib (≤ hari ini) dan catatan opsional; audit mencatat `penyaluran_dicatat`.
  - Program tutup/periode berakhir tidak menerima pendaftaran baru, tetapi pendaftaran berjalan tetap dapat diproses sampai final.

#### Modul Peminjaman Aset

**US-14 — Mengelola katalog aset**
- *Sebagai* Admin Pusat, *saya ingin* menambah dan memperbarui aset desa, *agar* warga melihat informasi aset yang akurat.
- **AC:**
  - Formulir aset memuat nama, kategori, deskripsi, stok total ≥ 0, kondisi (Baik/Rusak ringan/Rusak berat), dan status aktif; validasi lengkap.
  - Aset dapat diubah datanya; tidak ada penghapusan permanen (hanya nonaktif) sehingga riwayat peminjaman tetap utuh.
  - Aset nonaktif/stok 0 tidak dapat dipinjam dan tidak muncul sebagai pilihan di formulir warga; katalog publik menampilkan status yang sesuai.

**US-15 — Mengajukan peminjaman dengan cek ketersediaan**
- *Sebagai* Warga, *saya ingin* mengetahui ketersediaan aset pada tanggal yang saya pilih sebelum mengajukan, *agar* pengajuan saya tidak bentrok.
- **AC:**
  - Formulir menampilkan ketersediaan aset untuk rentang tanggal terpilih: `stok_total` − jumlah peminjaman `disetujui`/`dipinjam` yang tanggalnya beririsan.
  - Jumlah diminta di luar 1..ketersediaan ditolak dengan pesan yang menyebut jumlah tersedia; tanggal mulai tidak boleh lewat; tanggal selesai ≥ tanggal mulai.
  - Pengajuan valid tersimpan `menunggu_rt` dengan kode resi `LDS-ASET-...`; perubahan tanggal/jumlah setelah kirim hanya lewat revisi.

**US-16 — Persetujuan, siklus pinjam, dan pengembalian**
- *Sebagai* Admin RT/RW/Pusat, *saya ingin* menyetujui peminjaman dengan aman dan mencatat siklusnya, *agar* aset kembali tercatat dengan kondisi jelas.
- **AC:**
  - Sebelum approval Pusat, ketersediaan dihitung ulang secara atomik; bila tidak cukup, Setujui ditolak dengan pesan jumlah tersedia (dapat Minta Revisi/Tolak).
  - Hanya Admin Pusat yang dapat menandai `disetujui` → `dipinjam` → `dikembalikan`; setiap transisi tercatat di audit.
  - `dikembalikan` mewajibkan catatan kondisi saat kembali (5–500 karakter) dan mencatat tanggal kembali; peminjaman `dipinjam` yang melewati tanggal selesai ditandai "Terlambat dikembalikan" di daftar admin.
  - Peminjaman `ditolak`/`dibatalkan`/`dikembalikan` tidak mengunci stok; `disetujui`/`dipinjam` mengunci stok pada rentang tanggalnya.

#### Portal publik & dasbor

**US-17 — Portal publik dengan statistik agregat**
- *Sebagai* publik, *saya ingin* melihat profil desa, program bansos, katalog aset, dan statistik layanan, *agar* saya dapat menilai keterbukaan layanan.
- **AC:**
  - `/`, `/layanan`, `/bansos`, `/aset` dapat diakses tanpa login, responsif, dan menampilkan data terkini dari Supabase.
  - Statistik publik memuat total pengajuan per modul, jumlah final sukses per modul, rata-rata waktu proses (jam), tingkat persetujuan (%), dan jumlah pengaduan per kategori/selesai; semua tanpa identitas pribadi.
  - Angka statistik cocok dengan data uji (verifikasi manual pada data seed: 100%).
  - Halaman publik tidak pernah memuat nama warga, NIK, alamat, foto, atau isi pengaduan.

**US-18 — Melacak pengajuan dengan kode resi tanpa login**
- *Sebagai* Warga/publik, *saya ingin* melacak status pengajuan dengan kode resi, *agar* saya tahu perkembangannya tanpa login.
- **AC:**
  - `/lacak` menerima format `LDS-{SRT|ADU|BNS|ASET}-{YYMM}-{6 alfanumerik}` dan menampilkan jenis layanan, status, serta linimasa tahap (tahap, status, waktu WIB) tanpa nama/NIK/alamat/pelaku/catatan.
  - Kode tidak ditemukan/format salah menampilkan pesan netral tanpa detail data; percobaan enumerasi tidak mengembalikan data pengajuan lain.
  - Respons RPC pelacakan diperiksa: tidak mengandung kolom sensitif (lihat 4.11).

**US-19 — Dasbor & antrean Admin RT/RW**
- *Sebagai* Admin RT/RW, *saya ingin* melihat tugas wilayah saya berdasarkan urgensi, *agar* saya dapat memproses tepat waktu.
- **AC:**
  - Dasbor menampilkan kartu Menunggu Tindakan Saya, Mendekati Tenggat, Terlambat, dan Selesai (30 hari) yang dihitung dari data wilayahnya saja.
  - Antrean menampilkan keempat modul dengan filter modul/status dan pencarian nama/kode resi; urutan default tenggat terdekat; badge SLA tampil.
  - Detail pengajuan di luar wilayah tidak dapat diakses (RLS/RPC menolak) meskipun URL ditebak.

**US-20 — Dasbor analitik Admin Pusat**
- *Sebagai* Admin Pusat, *saya ingin* memantau volume, SLA, beban kerja RT/RW, dan tren layanan, *agar* saya dapat mengambil keputusan operasional.
- **AC:**
  - KPI total & per modul, menunggu Pusat, terlambat aktif, selesai, rata-rata waktu proses (jam), dan tingkat persetujuan (%) dihitung sesuai rumus 2.10.
  - Tabel/grafik beban kerja per RT/RW memuat jumlah pengajuan, menunggu tahap, dan rata-rata waktu respons tahap; daftar terlambat aktif dan aktivitas terbaru tersedia.
  - Angka dasbor direkonsiliasi dengan data uji andal (sampling 100% cocok); grafik memiliki label/teks pendamping (tidak hanya warna).
  - Hanya Admin Pusat (RLS) yang dapat mengakses seluruh data sumber dasbor ini.

#### Lintas fungsi

**US-21 — Aksesibilitas keyboard & tampilan responsif**
- *Sebagai* pengguna dengan keyboard/ponsel, *saya ingin* semua fitur dapat digunakan tanpa mouse di layar kecil, *agar* layanan inklusif.
- **AC:**
  - Semua tautan, tombol, input, tab, dialog, dan aksi tabel dapat difokuskan & dioperasikan dengan keyboard; urutan fokus logis; fokus terlihat (outline ≥ 2px, kontras ≥ 3:1); tersedia skip-link; `aria-current` pada navigasi aktif.
  - Dialog/menu mengelola fokus (focus trap, Esc menutup, fokus kembali ke pemicu); error formulir diumumkan (`aria-live`), label terasosiasi, dan error pertama difokuskan.
  - Tidak ada horizontal scroll pada 360×800, 768×1024, dan 1440×900; target sentuh ≥ 44×44 px; kontras teks ≥ 4,5:1; indikator status tidak hanya warna; `prefers-reduced-motion` dihormati.
  - Audit Lighthouse Accessibility ≥ 90 pada `/`, `/masuk`, `/verifikasi`, dan satu halaman dasbor per peran.

**US-22 — Keadaan antarmuka lengkap & umpan balik konsisten**
- *Sebagai* pengguna, *saya ingin* mendapat umpan balik jelas saat memuat, kosong, atau gagal, *agar* saya tidak bingung.
- **AC:**
  - Setiap halaman data memiliki: skeleton/loading, empty state dengan ajakan tindakan, error state dengan tombol "Coba lagi", dan toast sukses/gagal setelah aksi.
  - Tombol submit nonaktif dan menampilkan indikator saat proses; kegagalan tidak menghapus isian formulir.
  - Aplikasi berfungsi pada 2 versi terbaru Chrome, Edge, Firefox, dan Safari (desktop) serta Chrome Android/Safari iOS (smoke test alur utama).
  - Tidak ada teks hardcode data desa di komponen yang seharusnya berasal dari basis data/konfigurasi.

### 2.13 Non-Functional Requirements

| Kategori | Kebutuhan Terukur |
| --- | --- |
| **Aksesibilitas** | Target WCAG 2.1 AA untuk alur utama; seluruh fungsi dapat dioperasikan keyboard dengan fokus terlihat; skip-link; label & error terasosiasi; `aria-live` untuk error/toast; kontras teks ≥ 4,5:1 dan elemen fokus ≥ 3:1; target sentuh ≥ 44×44 px; status tidak hanya dibedakan warna; Lighthouse Accessibility ≥ 90 pada halaman utama (`/`, `/masuk`, `/verifikasi`, dasbor per peran). |
| **Responsif** | Tanpa horizontal scroll pada 360×800, 768×1024, 1440×900; navigasi berubah menjadi drawer/bottom nav di layar kecil; tabel padat berubah menjadi kartu/daftar terstruktur di ponsel; formulir satu kolom di ponsel. |
| **Kompatibilitas** | 2 versi terbaru Chrome, Edge, Firefox, Safari desktop; Chrome Android & Safari iOS (smoke test alur utama). |
| **Performa** | Code splitting per rute; target Lighthouse mobile lab: Performance ≥ 80, LCP ≤ 2,5 dtk pada halaman publik utama; query basis data memakai indeks pada kolom filter utama; tidak ada fetch berulang tanpa kebutuhan; aset gambar dioptimalkan. |
| **Keamanan & Privasi** | Deny-by-default RLS; transisi status hanya lewat RPC tervalidasi; tidak ada `service_role` di bundle frontend; rahasia hanya di env; data demo fiktif; NIK tidak pernah tampil di area publik; foto pengaduan di bucket privat dengan akses terbatas; tidak ada logging kredensial/token (detail 4.9). |
| **Keandalan** | Aplikasi tetap dapat menampilkan pesan error + "Coba lagi" saat jaringan/Supabase gagal; transisi status atomik (tidak ada data setengah jadi); data seed & demo tervalidasi sebelum penilaian; proyek Supabase tetap aktif selama 26–27 Desember 2026. |
| **Bahasa & Lokalisasi** | Seluruh UI berbahasa Indonesia; tanggal/waktu format Indonesia dan zona **WIB (Asia/Jakarta)**; nilai Rupiah format `Rp1.500.000`; istilah teknis dijelaskan singkat. |
| **Kualitas Data** | Validasi ganda: di klien (UX) dan basis data (CHECK/UNIQUE/FK); enum status konsisten; kolom `created_at`/`updated_at`; tidak ada angka statistik hardcode. |
| **Pemeliharaan** | TypeScript strict; lint/format; migrasi SQL tersimpan di repo; seed dapat dijalankan ulang; komponen alur persetujuan, timeline, badge SLA, dan form field reusable; README mengikuti `submission-template`. |
| **Lisensi & Atribusi** | Seluruh library/aset open source dengan lisensi sah (mis. MIT/ISC/Apache-2.0/OFL) dicatat di README; tidak memakai aset berhak cipta tanpa izin; lisensi karya diusulkan MIT untuk kode (dikonfirmasi di 5.3). |

### 2.14 Non-Goals (v1)

Hal-hal berikut **tidak** dibangun pada v1 dan tidak boleh menambah beban implementasi tanpa persetujuan:

- Integrasi Disdukcapil, verifikasi NIK nyata, atau pendaftaran akun warga mandiri (akun demo disediakan).
- Notifikasi email, WhatsApp, push, atau aplikasi pesan pihak ketiga.
- Tanda tangan elektronik tersertifikasi (BSrE) atau sertifikat digital; QR adalah verifikasi keabsahan internal simulasi.
- Multi-desa/multi-tenant, pengelolaan master wilayah/akun admin melalui UI, atau pengaturan jenis surat melalui UI (data di-seed).
- Pembayaran/retribusi, integrasi keuangan, atau fitur BUMDes.
- Unggah dokumen untuk surat dan bansos (hanya foto opsional untuk pengaduan).
- Generator PDF server; pencetakan surat memakai cetak browser A4.
- Aplikasi native, mode offline/PWA, dark mode, multibahasa, ekspor laporan CSV/PDF, pencarian global lintas entitas, chat, daftar tunggu bansos, atau penghapusan permanen aset.
- Kalender hari libur untuk perhitungan SLA (SLA memakai jam kalender).

---

## 3. AI System Requirements (Not Applicable)

Tidak ada fitur AI/ML pada LADESA v1. Seluruh perilaku (status, SLA, validasi, kuota, ketersediaan aset, statistik) bersifat **deterministik dan berbasis aturan**, sehingga tidak ada kebutuhan model, API AI, prompt, atau evaluasi output model. Bila di masa depan ditambahkan asisten/klasifikasi otomatis, diperlukan PRD terpisah dengan requirement dan evaluasi tersendiri.

---

## 4. Technical Specifications

### 4.1 Architecture Overview & Data Flow

```mermaid
flowchart LR
    subgraph Client["Browser (React SPA)"]
        PUB["Halaman Publik\n(beranda, katalog, verifikasi, lacak)"]
        WGA["Area Warga"]
        ADM["Area Admin RT/RW/Pusat"]
    end
    subgraph Supabase["Supabase Project"]
        AUTH["Auth\n(email+password)"]
        API["PostgREST\n(tables/views + RLS)"]
        RPC["RPC Functions\n(SECURITY DEFINER, tervalidasi)"]
        DB[("PostgreSQL")]
        STO["Storage\n(foto pengaduan, privat)"]
    end
    HOST["Hosting Statis\n(Vercel/Netlify + SPA rewrite)"]

    HOST --> Client
    Client -->|"login / sesi JWT"| AUTH
    Client -->|"SELECT data sesuai RLS"| API
    Client -->|"aksi transisi & publik terbatas"| RPC
    API --> DB
    RPC --> DB
    Client -->|"unggah/unduh foto via signed URL"| STO
```

**Prinsip aliran data**
- **Baca data terotorisasi**: komponen memanggil Supabase `.from(...).select(...)` dengan JWT pengguna; RLS menentukan baris yang terlihat. Tidak ada endpoint backend kustom.
- **Tulis/transisi status**: selalu melalui **RPC `SECURITY DEFINER`** dengan `search_path` aman; fungsi memeriksa `auth.uid()`, peran, wilayah, status saat ini, kepemilikan, dan invariant modul (kuota, ketersediaan, revisi) lalu memperbarui baris dan menulis `audit_log` dalam satu transaksi. RPC mengembalikan hasil atau melempar error berpesan jelas.
- **Publik**: hanya view/RPC proyeksi terbatas (`statistik_publik`, `program_bansos_publik`, `aset_publik`, `verifikasi_surat(kode)`, `lacak_pengajuan(kode_resi)`) yang dieksekusi dengan hak definer dan hanya mengembalikan kolom aman; tabel dasar tidak dapat dibaca anon.
- **Storage foto pengaduan**: bucket privat; unggah oleh warga yang login ke path `{warga_id}/{uuid}.{ext}`; akses baca melalui kebijakan storage untuk pemilik dan admin berwenang; tampilan memakai signed URL berumur pendek.

### 4.2 Stack, Hosting, dan Konfigurasi

| Komponen | Pilihan | Catatan |
| --- | --- | --- |
| Frontend | **React + Vite + TypeScript (strict) + Tailwind CSS** | SPA; React Router untuk rute publik/warga/admin dengan route guard berbasis peran; TanStack Query (disarankan) untuk cache & refetch data; React Hook Form + Zod untuk validasi formulir; Lucide (ISC) untuk ikon; Recharts (MIT) atau SVG ringan untuk grafik; library `qrcode` (MIT) untuk QR surat |
| Font & warna | **Plus Jakarta Sans** (OFL); palet hijau-mint + amber di atas latar terang | Token warna: primary gelap `#0F766E`, primary `#14B8A6`, mint muda `#CCFBF1`, amber `#F59E0B`, latar `#F8FAF9`, teks `#0F172A`; tidak hanya mengandalkan warna untuk status |
| Data & Auth | **Supabase** (PostgreSQL, Auth email+password, Row Level Security, RPC, Storage) | Proyek Supabase terpisah untuk demo; region terdekat (mis. Singapore); email konfirmasi dinonaktifkan untuk akun demo ter-seed agar login cepat |
| Hosting | **Vercel atau Netlify** (statis, HTTPS) | Wajib SPA rewrite: semua rute → `index.html` agar refresh `/verifikasi/:kode` tidak 404; preview deployment untuk uji sebelum final |
| Env frontend | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PUBLIC_BASE_URL` | Anon key memang publik; tidak ada rahasia lain di bundle; `.env` tidak di-commit |
| Seed | `supabase/migrations/*.sql` + `scripts/seed.*` (`npm run seed`) | Memakai `SUPABASE_SERVICE_ROLE_KEY` hanya di lingkungan lokal/CLI, tidak pernah diekspos ke browser; seed idempoten dan mengisi timestamp relatif terhadap waktu seeding |
| Build/QA | Node LTS, lockfile di-commit, ESLint + Prettier, `tsc --noEmit`, build produksi | Versi dependency dipin; tidak memakai paket berlisensi tidak jelas |

**Rute utama (ringkas):** publik `/`, `/layanan`, `/bansos`, `/aset`, `/verifikasi`, `/verifikasi/:kode`, `/lacak`, `/lacak/:kode`, `/masuk`; warga `/app/*`; admin RT/RW `/admin/*`; Admin Pusat `/pusat/*`. Guard rute mengarahkan pengguna tanpa sesi ke `/masuk` dan pengguna dengan peran salah ke beranda perannya.

### 4.3 Domain Data Model

Skema final ditulis sebagai migrasi SQL; tabel berikut adalah kontrak data tingkat produk.

| Entitas | Field Kunci | Aturan Penting |
| --- | --- | --- |
| `rw` | `id`, `kode` (RW 01/02), `nama` | 2 baris seed |
| `rt` | `id`, `rw_id` FK, `kode` (RT 001–004), `nama` | 4 baris seed; relasi RT→RW |
| `profiles` | `id` (= `auth.users.id`), `nama_lengkap`, `nik` (16 digit dummy), `alamat`, `rt_id`, `rw_id`, `role` (`warga`/`admin_rt`/`admin_rw`/`admin_pusat`), `no_hp` (dummy), `created_at` | CHECK peran–wilayah: `admin_rt` wajib `rt_id`; `admin_rw` wajib `rw_id`; `warga` wajib `rt_id` & `rw_id`; `admin_pusat` tidak terikat. NIK unik. Profil dibuat oleh seed/trigger, tidak dapat mengubah peran/wilayah sendiri |
| `jenis_surat` | `kode` PK (SKD, SKTM, SKU, SPN, SKL, SKCK), `nama`, `deskripsi`, `field_schema` JSONB, `persyaratan` TEXT[], `template_body` | Data master di-seed; dibaca semua pengguna login |
| `surat_pengajuan` | `id`, `kode_resi` UNIQUE, `warga_id`, `jenis_surat_kode`, `status`, `return_stage`, `data` JSONB, `stage_entered_at`, `submitted_at`, `nomor_surat` UNIQUE NULL, `kode_verifikasi` UNIQUE NULL, `tanggal_terbit` NULL, `created_at`, `updated_at` | Status enum modul; CHECK `return_stage` terisi hanya saat `status='revisi'`; nomor & kode terverifikasi terisi hanya saat `disetujui` |
| `pengaduan` | `id`, `kode_resi` UNIQUE, `warga_id`, `kategori`, `judul`, `deskripsi`, `patokan_lokasi` NULL, `foto_path` NULL, `status`, `return_stage`, `stage_entered_at`, `submitted_at`, `created_at`, `updated_at` | Status enum; `foto_path` menunjuk objek Storage privat |
| `bansos_program` | `id`, `nama`, `kategori`, `deskripsi`, `syarat` TEXT[], `kuota` INT CHECK > 0, `periode_mulai`, `periode_selesai` CHECK ≥ mulai, `dibuka` BOOL, `created_by`, `created_at`, `updated_at` | Perubahan data inti ditolak RPC bila sudah ada pendaftaran |
| `bansos_pendaftaran` | `id`, `kode_resi` UNIQUE, `program_id`, `warga_id`, `alasan`, `penghasilan` NUMERIC ≥ 0, `tanggungan` INT ≥ 0, `kondisi_khusus` NULL, `status`, `return_stage`, `stage_entered_at`, `submitted_at`, `tanggal_penyaluran` NULL, `catatan_penyaluran` NULL, `created_at`, `updated_at` | UNIQUE `(program_id, warga_id)`; status enum termasuk `disetujui`, `tersalurkan`, `ditolak`, `dibatalkan`, `revisi` |
| `aset` | `id`, `nama`, `kategori`, `deskripsi`, `stok_total` INT ≥ 0, `kondisi` (`Baik`/`Rusak ringan`/`Rusak berat`), `aktif` BOOL, `created_at`, `updated_at` | Tidak ada DELETE; nonaktifkan |
| `peminjaman_aset` | `id`, `kode_resi` UNIQUE, `aset_id`, `warga_id`, `jumlah` INT > 0, `tanggal_mulai`, `tanggal_selesai` CHECK ≥ mulai, `keperluan`, `status`, `return_stage`, `stage_entered_at`, `submitted_at`, `tanggal_ambil` NULL, `tanggal_kembali` NULL, `catatan_kondisi_kembali` NULL, `created_at`, `updated_at` | Status enum termasuk `disetujui`, `dipinjam`, `dikembalikan`; CHECK catatan kondisi wajib saat `dikembalikan` |
| `audit_log` | `id`, `jenis_layanan`, `pengajuan_id`, `actor_id` NULL (sistem), `actor_peran`, `actor_nama`, `aksi`, `tahap` NULL, `catatan` NULL, `created_at` | **Insert-only**; tanpa policy UPDATE/DELETE; hanya ditulis RPC; indeks pada `(jenis_layanan, pengajuan_id, created_at)` |
| `nomor_surat_counter` | `jenis_surat_kode`, `tahun`, `terakhir` | PK `(jenis_surat_kode, tahun)`; di-update dengan penguncian baris (`SELECT ... FOR UPDATE` / upsert atomik) di RPC penerbitan surat |

**Aturan umum:** semua id pengajuan memakai UUID; `kode_resi` dibuat sistem dengan format 2.9; timestamp memakai `timestamptz`; indeks tambahan pada `status`, `stage_entered_at`, kolom FK, `kode_resi`, `kode_verifikasi`, `nomor_surat`; status dibatasi CHECK/enum; semua query yang menampilkan daftar mengurutkan berdasarkan tenggat/`created_at` dan mendukung filter modul/status.

### 4.4 Autentikasi, Peran, dan RLS

**Autentikasi**
- Supabase Auth email+password; seluruh akun (Warga, Admin RT, Admin RW, Admin Pusat) adalah akun email dengan profil terkait. Tidak ada registrasi publik di v1.
- Profil dan klaim peran diambil dari tabel `profiles` melalui fungsi helper `auth_role()`, `auth_rt_id()`, `auth_rw_id()` (SECURITY DEFINER, `STABLE`, `search_path` dikunci) yang dipakai kebijakan RLS.
- Halaman login menyediakan tombol **Masuk cepat** untuk 4 akun demo utama (Warga RT 001/RW 01, Admin RT 001, Admin RW 01, Admin Pusat) dengan memanggil `signInWithPassword`. Kredensial demo dikirim melalui kanal pengumpulan resmi/panitia, tidak ditulis di README publik. Semua data adalah fiktif.

**Matriks kebijakan RLS (ringkas)**

| Tabel | Warga | Admin RT | Admin RW | Admin Pusat | Anon |
| --- | --- | --- | --- | --- | --- |
| `rw`, `rt` | SELECT (untuk tampilan wilayah) | SELECT | SELECT | SELECT | Tidak langsung (nama desa/wilayah lewat RPC publik bila perlu) |
| `profiles` | SELECT & UPDATE terbatas milik sendiri | SELECT profil warga di RT-nya | SELECT profil warga di RW-nya | SELECT semua | Tidak ada |
| `jenis_surat` | SELECT | SELECT | SELECT | SELECT | Lewat view/RPC publik (nama, deskripsi, persyaratan) |
| `surat_pengajuan` / `pengaduan` / `bansos_pendaftaran` / `peminjaman_aset` | SELECT milik sendiri (`warga_id = auth.uid()`) | SELECT & aksi hanya baris dengan RT = RT-nya (join `profiles`/`rt`) | SELECT & aksi hanya baris dengan RW = RW-nya | SELECT semua | Tidak ada akses tabel dasar |
| `bansos_program`, `aset` | SELECT semua yang relevan (warga boleh melihat katalog/program) | SELECT | SELECT | SELECT + INSERT/UPDATE (via RPC/tabel terbatas) | Hanya lewat view/RPC proyeksi publik |
| `audit_log` | SELECT baris milik pengajuannya | SELECT baris pengajuan di RT-nya | SELECT baris pengajuan di RW-nya | SELECT semua | Tidak ada akses tabel dasar |
| `nomor_surat_counter` | Tidak ada | Tidak ada | Tidak ada | Tidak ada akses langsung (hanya RPC) | Tidak ada |
| Storage foto | Objek milik sendiri (path `{uid}/...`) | Objek pengaduan di RT-nya | Objek pengaduan di RW-nya | Semua | Tidak ada |

**Prinsip RLS**
- Aktifkan RLS di **semua** tabel domain; tidak ada policy `USING (true)` untuk tabel dasar; akses anon hanya melalui RPC/view terbatas dengan hak definer.
- **Tidak ada policy INSERT/UPDATE/DELETE langsung** untuk tabel pengajuan/audit; seluruh perubahan status lewat RPC `SECURITY DEFINER` yang memvalidasi ulang peran, wilayah, status, dan invariant. SELECT langsung tetap melalui RLS.
- Hak eksekusi RPC diberikan hanya ke `authenticated` (aksi) atau `anon, authenticated` (verifikasi/lacak/statistik publik); fungsi publik memakai parameter tervalidasi dan mengembalikan hanya kolom proyeksi aman.
- Semua fungsi definer menetapkan `search_path = public, pg_temp` (atau skema eksplisit) dan tidak mengeksekusi SQL dinamis dari input pengguna.

### 4.5 RPC Transisi & Integritas Alur

Fungsi utama (nama dapat disesuaikan saat implementasi, perilaku wajib sesuai spesifikasi):

| Fungsi | Pemanggil | Tanggung Jawab |
| --- | --- | --- |
| `ajukan_surat`, `ajukan_pengaduan`, `daftar_bansos`, `ajukan_peminjaman` | Warga | Validasi payload & hak, membuat `kode_resi`, status `menunggu_rt`, `stage_entered_at=now()`, menulis audit `diajukan`; untuk peminjaman juga validasi ketersediaan awal; untuk bansos validasi program buka, periode, belum mendaftar |
| `aksi_surat`, `aksi_pengaduan`, `aksi_bansos`, `aksi_peminjaman` | Admin sesuai tahap | Validasi peran+wilayah+status; `setujui` / `minta_revisi` / `tolak`; untuk Pusat+Setujui menjalankan efek final modul: surat (nomor, kode verifikasi, tanggal terbit), pengaduan (`selesai`), bansos (`disetujui` + cek kuota), aset (`disetujui` + cek ulang ketersediaan); menulis audit |
| `kirim_revisi` | Warga pemilik | Hanya saat `revisi`; validasi payload baru; status kembali ke `menunggu_{return_stage}`, `stage_entered_at=now()`, audit `revisi_dikirim` |
| `batalkan_pengajuan` | Warga pemilik | Hanya saat status belum final; status `dibatalkan`, audit `dibatalkan` |
| `kelola_program_bansos` (buat/ubah/buka-tutup) | Admin Pusat | Validasi field; kunci perubahan data inti jika sudah ada pendaftaran; audit perubahan master (opsional tercatat) |
| `catat_penyaluran_bansos` | Admin Pusat | Transisi `disetujui` → `tersalurkan`; tanggal penyaluran wajib; audit |
| `kelola_aset` (buat/ubah/nonaktif) | Admin Pusat | Validasi field; tanpa DELETE; audit perubahan master (opsional) |
| `tandai_dipinjam` / `tandai_dikembalikan` | Admin Pusat | `disetujui` → `dipinjam` → `dikembalikan`; catatan kondisi wajib saat kembali; audit |
| `verifikasi_surat(kode)` | Publik | Mengembalikan proyeksi aman surat terverifikasi (jenis, nomor, tanggal, desa, nama disamarkan, status sah) |
| `lacak_pengajuan(kode_resi)` | Publik | Mencari lintas 4 tabel; mengembalikan jenis layanan, status, linimasa tahap (waktu, aksi, tahap) tanpa nama/NIK/alamat/pelaku/catatan |
| `statistik_publik()` | Publik | Mengembalikan agregat: total & final sukses per modul, rata-rata waktu proses (jam), tingkat persetujuan, jumlah pengaduan per kategori/selesai |

**Invarian yang wajib ditegakkan di RPC/DB:** transisi status hanya sesuai diagram 2.4; catatan revisi/tolak minimal 10 karakter; aksi tahap hanya oleh peran+wilayah yang cocok; nomor surat unik per jenis+tahun; kode verifikasi & kode resi unik; kuota bansos tidak terlampaui; ketersediaan aset dicek ulang saat approval akhir; audit selalu menyertai perubahan status; tidak ada perubahan pada data yang sudah final (kecuali transisi siklus lanjutan yang diizinkan: `disetujui→tersalurkan`, `disetujui→dipinjam→dikembalikan`).

### 4.6 Nomor Surat, Kode Verifikasi, Kode Resi, dan QR

| Artefak | Format | Aturan |
| --- | --- | --- |
| **Nomor surat** | `DS-SM/{KODE}/{TAHUN}/{URUT}` mis. `DS-SM/SKD/2026/0001`; `KODE` ∈ {SKD, SKTM, SKU, SPN, SKL, SKCK}; `URUT` 4 digit mulai 0001 per jenis per tahun | Dibuat hanya saat Admin Pusat Setujui; counter dikunci dalam transaksi; tidak pernah berubah |
| **Kode verifikasi surat** | `VRF-XXXX-XXXX` (8 karakter alfanumerik kapital acak, tanpa karakter ambigu) | Unik; disimpan di `surat_pengajuan.kode_verifikasi`; QR berisi `${VITE_PUBLIC_BASE_URL}/verifikasi/{kode}` |
| **Kode resi** | `LDS-{SRT\|ADU\|BNS\|ASET}-{YYMM}-{6 alfanumerik kapital}` mis. `LDS-SRT-2612-7K2M9Q` | Unik lintas modul; YYMM = tahun-bulan pembuatan (WIB); dipakai untuk lacak publik |
| **QR** | Gambar QR yang dirender dari URL verifikasi | Dicetak pada surat; dapat dipindai kamera ponsel; halaman verifikasi tidak memerlukan login |
| **Penyamaran nama** | Nama depan & belakang disamarkan sebagian: huruf pertama dipertahankan, sisanya `*`, inisial gelar dihilangkan; mis. `Budi Santoso` → `B*** S******` | Wajib pada verifikasi publik; NIK/alamat tidak pernah dikirim ke klien anon |

### 4.7 Aturan Perhitungan SLA & Statistik

- **Sumber waktu:** semua timestamp PostgreSQL `timestamptz` (UTC); tampilan dikonversi ke `Asia/Jakarta` (WIB). Perhitungan tenggat memakai selisih waktu absolut sehingga tidak terpengaruh zona waktu perangkat pengguna.
- **Durasi tahap:** `D_rt = 24 jam`, `D_rw = 24 jam`, `D_pusat = 48 jam` (konstanta konfigurasi aplikasi & fungsi SQL; tidak hardcode tersebar).
- **Tahap aktif:** selama `status ∈ {menunggu_rt, menunggu_rw, menunggu_pusat}`, `elapsed = now − stage_entered_at`. Persentase = `elapsed / D_tahap`. Indikator: Tepat waktu (≤ 75%), Mendekati tenggat (> 75% dan ≤ 100%), Terlambat (> 100%). Saat `revisi`, tidak ada SLA aktif. Saat keluar dari tahap (aksi admin), SLA tahap itu dibekukan berdasarkan `waktu_aksi − stage_entered_at` dan disimpan/dihitung untuk tampilan linimasa & metrik respons.
- **Revisi:** `kirim_revisi` menetapkan `stage_entered_at = waktu kirim` dan status ke `menunggu_{return_stage}`; tenggat baru berlaku untuk tahap tujuan. Waktu selama `revisi` (menunggu warga) **tidak** dihitung sebagai waktu respons admin.
- **Metrik dasbor & publik:**
  - `keputusan_akhir_at` = waktu pengajuan **pertama kali** mencapai `disetujui` (surat/bansos/aset), `selesai` (pengaduan), atau `ditolak`. Status siklus lanjutan (`tersalurkan`, `dipinjam`, `dikembalikan`) tidak mengubah `keputusan_akhir_at`.
  - `rata_rata_waktu_proses = AVG(keputusan_akhir_at − submitted_at)` dalam jam untuk semua pengajuan yang sudah memiliki keputusan akhir (disetujui/selesai atau ditolak); `dibatalkan` dikecualikan; bila belum ada data, tampil `—`.
  - `final_sukses` = pengajuan yang saat ini berstatus: surat `disetujui`; pengaduan `selesai`; bansos `disetujui`/`tersalurkan`; aset `disetujui`/`dipinjam`/`dikembalikan`. `tingkat_persetujuan = final_sukses / (final_sukses + ditolak) × 100%`; `dibatalkan` & yang masih berjalan dikecualikan; bila penyebut 0, tampil `—`.
  - `beban_kerja(rt/rw)`: jumlah pengajuan yang wilayahnya RT/RW tersebut (semua modul), jumlah yang sedang menunggu tahap wilayah itu, rata-rata waktu respons untuk tahap yang sudah selesai di wilayah itu.
  - Statistik publik memakai rumus yang sama, dihitung dari seluruh data, tanpa dimensi yang mengidentifikasi individu.
- **Konsistensi:** angka dihitung di basis data (view/RPC) agar dasbor Admin Pusat, dasbor wilayah, dan statistik publik memakai definisi yang sama; frontend hanya memformat tampilan.

### 4.8 Integration Points

| Integrasi | Mekanisme | Batasan |
| --- | --- | --- |
| Supabase Auth | `@supabase/supabase-js` `signInWithPassword`, `getSession`, `onAuthStateChange`, `signOut` | Email+password; tidak ada registrasi publik; sesi disimpan standar Supabase |
| Database & API | PostgREST otomatis + RPC; tanpa server aplikasi kustom | Semua akses memakai anon key + JWT; RLS & RPC sebagai gerbang keamanan |
| Storage | Bucket privat `pengaduan-foto`; unggah via Supabase Storage API; baca via signed URL | JPG/PNG/WebP ≤ 2 MB; validasi MIME & ukuran di klien dan kebijakan bucket |
| Hosting statis | Vercel/Netlify; build `npm run build`; output `dist/`; rewrite SPA | Env produksi diatur di dashboard hosting; domain HTTPS publik |
| Cetak surat | HTML + CSS `@media print` (A4) dan `window.print()` | Tidak ada layanan PDF eksternal |
| QR | Library `qrcode` menghasilkan gambar QR dari URL verifikasi | QR diarahkan ke domain publik yang dikonfigurasi (`VITE_PUBLIC_BASE_URL`) |
| Pihak ketiga lain | Tidak ada (tanpa WhatsApp gateway, email transaksional, Disdukcapil, payment) | Non-goals v1 |

### 4.9 Security & Privacy

- **Model ancaman utama:** kebocoran data warga antar-peran/wilayah, akses anon ke tabel dasar, eskalasi peran, manipulasi status/kuota/stok lewat panggilan API langsung, duplikasi nomor surat, akses foto pengaduan tanpa hak, kebocoran data pribadi di halaman publik/QR, kredensial rahasia di bundle publik.
- **Kontrol:**
  1. **RLS deny-by-default** pada semua tabel domain; akses anon hanya lewat RPC/view proyeksi terbatas; tidak ada policy permisif untuk `anon` pada tabel dasar.
  2. **Transisi lewat RPC definer** dengan validasi ulang peran, wilayah, kepemilikan, status, dan invariant; hak eksekusi dibatasi; `search_path` dikunci; tidak ada SQL dinamis dari input.
  3. **Uji negatif RLS wajib** sebelum deploy (lihat 4.11) memakai token tiap peran dan anon key; hasil dilampirkan di dokumen ringkasan/uji.
  4. **Minimisasi data:** hanya data yang diperlukan (nama, NIK dummy, alamat, RT/RW, kontak dummy, field pengajuan). Tidak ada NIK asli, foto KTP, atau data sensitif nyata. Data demo fiktif; label simulasi pada surat.
  5. **Privasi publik:** verifikasi surat hanya mengembalikan proyeksi aman (nama disamarkan); pelacakan kode resi tanpa identitas; statistik teragregasi; respons error publik netral (tidak membedakan kode tidak ada vs tidak valid secara berlebihan).
  6. **Rahasia:** `SUPABASE_SERVICE_ROLE_KEY` hanya di env lokal/seed dan dashboard server-side, tidak pernah di `VITE_*`; `.env` di-ignore; tidak mencetak token/kredensial ke log atau pesan error.
  7. **Storage:** bucket privat; nama file acak `{warga_id}/{uuid}.{ext}`; validasi tipe & ukuran; signed URL kedaluwarsa singkat; tidak ada bucket publik.
  8. **XSS/Injeksi:** React meng-escape output; tidak memakai `dangerouslySetInnerHTML` untuk data pengguna; surat dirender dari komponen React + data tervalidasi; Supabase SDK memakai query terparameter.
  9. **Audit:** insert-only, ditulis dalam transaksi yang sama dengan perubahan status; tidak dapat diubah dari klien.
  10. **Kepatuhan UU PDP No. 27/2022 (prinsip):** pembatasan tujuan, minimisasi data, pembatasan akses berbasis peran/wilayah, transparansi bahwa ini data simulasi, dan penghapusan/penyegaran data demo melalui seed ulang setelah kompetisi bila perlu. Tidak ada pelacakan pihak ketiga/analytics invasif di web.
- **Penanganan error:** pesan pengguna berbahasa Indonesia dan tidak membocorkan detail internal; pelanggaran RLS ditampilkan sebagai "Akses ditolak" atau "Data tidak ditemukan"; detail teknis hanya di console pengembangan tanpa data sensitif.

### 4.10 Konsistensi Implementasi & Komponen Reusable

- **Komponen inti:** `StatusBadge`, `SlaBadge`, `ApprovalPanel` (tombol + dialog catatan), `Timeline` (audit trail), `RequestCard`, `RequestTable` (responsif → kartu di ponsel), `FileUpload` (foto), `FormField`/`FormErrorSummary`, `EmptyState`, `ErrorState`, `PageHeader`, `RoleShell` (sidebar/drawer), `StatCard`, `BarChart`/`LineChart`.
- **Satu lapisan domain di frontend** (`src/lib` / `src/features/*`): tipe status & label, aturan aksi per peran/tahap, pemanggilan RPC, format tanggal/WIB/Rupiah, dan hook query yang dipakai ulang oleh keempat modul. Tidak menduplikasi logika status/SLA di banyak komponen.
- **Konsistensi UI:** token warna/tipografi Tailwind; spasi dan radius konsisten; fokus terlihat global; dialog konfirmasi untuk aksi ireversibel (Tolak, Batalkan, Setujui final); toast sukses/gagal; tidak ada `alert()`/`confirm()` bawaan browser untuk alur utama.

### 4.11 Testing & Acceptance Strategy

**Level pengujian**
1. **Statis:** `tsc --noEmit`, lint, build produksi tanpa error.
2. **Unit (Vitest, disarankan):** fungsi murni — indikator SLA (batas 75%/100%, jeda revisi), format & mask NIK/nama, validasi format kode resi/verifikasi, perhitungan ketersediaan aset (termasuk irisan tanggal), aturan kuota, format nomor surat.
3. **Integrasi/RLS (SQL/HTTP dengan token peran):** skrip uji negatif memakai anon key, JWT Warga 1, Warga 2, Admin RT 001, Admin RT 003, Admin RW 01, Admin RW 02, Admin Pusat. Hasil dicatat untuk bukti di dokumen ringkasan.
4. **Fungsional/manual (checklist):** matriks di bawah; bila waktu memungkinkan, otomatisasi jalur kritis dengan Playwright.
5. **UI/UX:** viewport 360×800, 768×1024, 1440×900; navigasi keyboard; Lighthouse (Accessibility ≥ 90 pada halaman utama); uji cetak A4; pindai QR dari layar/hp.
6. **Uji rilis:** live URL & seluruh tautan dibuka di jendela Incognito/Private, refresh pada rute dalam (`/verifikasi/...`, `/app/...`) tidak 404, video & PDF dapat diakses.

**Matriks uji kunci**

| ID | Skenario | Ekspektasi |
| --- | --- | --- |
| T-01 | Login 4 akun demo (form & tombol cepat) dan logout | Diarahkan ke beranda peran yang benar; sesi bertahan saat refresh; logout mengunci rute |
| T-02 | Warga 1 membuka URL detail pengajuan milik Warga 2; query API langsung | 0 data/tidak ditemukan; RLS menolak; tidak ada data di respons |
| T-03 | Admin RT 001 mencoba membaca/memproses pengajuan RT 003; Admin RT 003 memproses RT-nya | Ditolak untuk luar wilayah; berhasil untuk wilayah sendiri |
| T-04 | Admin RW 01 mencoba mengakses data RW 02 | Ditolak (baca & aksi) |
| T-05 | Anon key query langsung ke tabel `surat_pengajuan`, `profiles`, `audit_log`, Storage | Ditolak/kosong; hanya RPC publik yang berhasil |
| T-06 | Verifikasi surat valid, kode salah, kode tidak ada | Valid: tampil nomor/jenis/tanggal/nama disamarkan tanpa NIK/alamat; lainnya pesan netral; respons jaringan diperiksa bebas PII |
| T-07 | Lacak kode resi tiap modul & kode acak | Tampil status + linimasa tanpa identitas; kode acak → pesan netral tanpa data |
| T-08 | Alur surat: bahagia, revisi RW, tolak RT, batal, dua approval berurutan/bersamaan | Semua transisi & audit benar; nomor surat unik berurutan; surat terbit hanya setelah Setujui Pusat; cetak A4 & QR berfungsi |
| T-09 | Pengaduan: tanpa foto, dengan foto, file > 2 MB/format salah, tanggapan kosong | Validasi & unggah sesuai; aksi tanpa tanggapan ditolak; foto tidak dapat diakses anon/publik |
| T-10 | Bansos: program tutup, daftar ganda, kuota penuh, dua approval Pusat bersamaan | Pendaftaran/approval ditolak sesuai aturan; kuota tidak pernah terlampaui |
| T-11 | Aset: stok kurang di awal, bentrok saat approval akhir, pengembalian tanpa catatan, lewat tanggal selesai | Validasi & re-cek bekerja; catatan wajib; badge terlambat muncul; stok tidak over-alokasi |
| T-12 | SLA: data seed tepat waktu/mendekati/terlambat; item revisi; item baru dikirim revisi | Indikator sesuai batas 75%/100%; tenggat jeda saat revisi; tenggat baru setelah kirim revisi |
| T-13 | Rekonsiliasi angka dasbor & statistik publik dengan data seed/transaksi uji | 100% cocok dengan rumus 4.7; tidak ada angka hardcode |
| T-14 | Formulir kosong/tidak valid di semua modul | Pesan error inline + ringkasan, fokus ke error pertama, tidak ada data tersimpan |
| T-15 | Keyboard-only pada alur utama; viewport 360/768/1440 | Semua kontrol terjangkau, fokus terlihat, dialog Esc, tidak ada horizontal scroll |
| T-16 | Lighthouse Accessibility halaman utama & dasbor per peran | Skor ≥ 90 |
| T-17 | Cetak surat A4 dan pindai QR | PDF terbaca tanpa terpotong; QR membuka URL verifikasi yang benar |
| T-18 | Smoke test live URL di Incognito; refresh rute dalam | Semua tautan & deep link berfungsi; tidak ada halaman error hosting |

**Bukti yang dikumpulkan untuk luaran lomba:** tangkapan layar desktop & seluler tiap modul/halaman publik, hasil matriks T-01…T-18 (ringkas), tautan live/repo/video, dan catatan akun demo (dikirim via kanal resmi).

---

## 5. Risks & Roadmap

### 5.1 Phased Rollout & Rencana 3 Hari

Jadwal resmi hanya menetapkan tenggat pengumpulan **25 Desember 2026, 23.59 WIB**; rencana harian berikut adalah target internal untuk menjaga ruang perbaikan.

| Fase | Target Waktu | Lingkup | Deliverable / Exit Criteria |
| --- | --- | --- | --- |
| **Hari 0 — Fondasi** | 22 Des (setelah PRD disetujui) | Setup repo dari `submission-template`; proyek Supabase; migrasi tabel, enum, constraint, indeks, RLS, helper peran, RPC inti; seed data & akun demo; token desain Tailwind, `RoleShell`, komponen dasar; Auth + login + masuk cepat + route guard | Login 4 peran berfungsi; RLS dasar lulus uji asap; data seed tampil; build & deploy awal ke URL sementara |
| **Hari 1 — Dua modul pertama** | 23 Des | Mesin alur bersama (status, aksi, timeline, SLA badge, dialog catatan); Modul **Surat** end-to-end (form 6 jenis, approval, penomoran, cetak A4, QR, verifikasi publik); Modul **Pengaduan** end-to-end (foto opsional, tanggapan wajib); mulai halaman publik | Alur surat & pengaduan lulus uji bahagia + revisi/tolak/batal; surat dapat dicetak & diverifikasi; milestone 2 modul |
| **Hari 2 — Empat modul + dasbor** | 24 Des | Modul **Bansos** (program, pendaftaran, kuota, penyaluran); Modul **Aset** (katalog, ketersediaan, siklus pinjam-kembali); dasbor Admin RT/RW & Admin Pusat; statistik publik; lacak kode resi; uji RLS lengkap | 4 modul tuntas end-to-end; dasbor & statistik cocok dengan data uji; mulai menyusun draf PDF ringkasan & skrip video |
| **Hari 3 — Hardening & pengumpulan** | 25 Des | Perbaikan aksesibilitas (keyboard, fokus, kontras, ARIA), responsif 360/768/1440, validasi, loading/empty/error; regresi T-01…T-18; deploy final; README mengikuti template + petunjuk alur; PDF 3–5 halaman; video ≤ 3 menit; cek semua tautan di Incognito; kirim sebelum **23.59 WIB** | Checklist Lampiran B guidebook 100% tercentang; tautan live/repo/video/PDF dapat diakses; tidak ada bug blocker |

**Fase pasca-kompetisi (bukan komitmen v1):**
- **v1.1:** notifikasi dalam aplikasi/email/WhatsApp, ekspor laporan CSV/PDF, manajemen master data (jenis surat, wilayah, akun admin) via UI, kalender hari libur untuk SLA.
- **v2.0:** TTE tersertifikasi (BSrE), integrasi Disdukcapil/verifikasi NIK, multi-desa multi-tenant, PWA/offline, pendaftaran akun warga mandiri, asisten klasifikasi pengaduan (memerlukan PRD & evaluasi AI terpisah).

### 5.2 Risks & Mitigations

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| **4 modul setara dalam 3 hari** melebihi kapasitas tim | Fitur tidak tuntas/fungsional dangkal | Mesin alur, komponen timeline/approval/SLA/table reusable; kerjakan vertical slice per modul; prioritaskan alur bahagia + revisi/tolak + kasus tepi utama; fitur P1 (foto pengaduan) dapat dinonaktifkan bila kritis; tinjau progres tiap akhir hari |
| **Salah konfigurasi RLS** menyebabkan kebocoran data antar-peran/wilayah | Kegagalan kategori B & risiko privasi | Deny-by-default; RPC sebagai satu-satunya jalur tulis; skrip uji negatif T-02…T-05 wajib lulus sebelum deploy; review kebijakan per tabel; tidak memakai policy `USING (true)` |
| **Kredensial/rahasia bocor** (service role) | Akses penuh tak sah ke database | Service role hanya untuk seed lokal/CLI; env `VITE_*` hanya URL + anon key; `.env` di-ignore; rotasi kunci bila perlu |
| **Supabase tidak tersedia/lambat** saat penilaian (26–27 Des) | Aplikasi tidak dapat diuji | Proyek dibuat lebih awal, dipakai uji harian agar tetap aktif; hindari perubahan merusak setelah 25 Des; tangani error jaringan dengan pesan + coba lagi; pantau kuota gratis; siapkan bukti seed ulang |
| **Bug hosting / SPA rewrite** (refresh rute dalam 404) | Juri melihat halaman error | Konfigurasi rewrite semua rute ke `index.html`; uji deep link di Incognito (T-18); CI build sebelum promote |
| **Nomor surat ganda / kuota / stok terlampaui** karena aksi bersamaan | Data tidak valid, kehilangan kepercayaan | Transaksi + penguncian baris di RPC; constraint UNIQUE; cek ulang ketersediaan & kuota; uji dua permintaan bersamaan (T-08, T-10, T-11) |
| **Kebocoran PII di halaman/QR publik** | Pelanggaran privasi & penilaian | Proyeksi aman di RPC; nama disamarkan; uji respons jaringan T-06/T-07; tidak ada tabel dasar yang dapat dibaca anon |
| **SLA/statistik tidak konsisten** antara tampilan & data | Kehilangan kredibilitas analisis | Rumus tunggal di 4.7; hitung di basis data/view; T-12/T-13; hindari angka hardcode |
| **Waktu habis untuk PDF ringkasan/video** | Pengumpulan tidak lengkap | Draf PDF & skrip video dimulai 24 Des; rekam video dari aplikasi live, bukan slideshow; checklist Lampiran B dicek 25 Des pagi |
| **Kesalahan input pengguna/juri saat demo** | Alur tampak tidak berfungsi | Tombol masuk cepat; data seed beragam status; README langkah uji; pesan validasi jelas; reset seed sebelum penilaian |
| **Perbedaan zona waktu** pada SLA/tanggal | Indikator salah | Simpan `timestamptz` UTC; konversi WIB hanya di tampilan; seed timestamp relatif terhadap waktu seed |
| **Scope creep** (permintaan fitur baru di tengah jalan) | Deadline terlewati | Non-goals 2.14; perubahan lingkup harus disetujui eksplisit dan menggantikan prioritas lain |

### 5.3 Open Questions / Decisions Needed

- [ ] **Akun & proyek Supabase** serta **akun hosting** (Vercel/Netlify) — belum dikonfirmasi; perlu tersedia sebelum setup Hari 0. Tentukan juga region proyek dan siapa pemilik organisasi.
- [ ] **Foto pengaduan**: PRD menetapkan foto opsional via Supabase Storage sebagai P1; konfirmasi jika ingin dinonaktifkan sejak awal bila waktu setup Storage dianggap berisiko.
- [ ] **Pembagian tugas & kapasitas tim** (2–4 orang, jam kerja efektif 22–25 Des) — perlu eksplisit agar target 4 modul setara realistis.
- [ ] **Lisensi karya**: usulan MIT untuk kode; konfirmasi pencantuman nama anggota tim di README (tanpa NIM/HP sesuai template) dan atribusi aset.
- [ ] **Nama "LADESA"**: belum ditemukan produk identik dalam pencarian cepat, tetapi belum dilakukan pengecekan merek formal; konfirmasi sebelum publikasi final.
- [ ] **Kanal pengiriman kredensial demo** ke panitia/juri (form pengumpulan resmi atau WhatsApp narahubung) dan isi pesan; pastikan tidak ditulis di README publik.
- [ ] **Konfirmasi akhir ruang lingkup**: tidak ada fitur tambahan di luar 2.1–2.14 sebelum 25 Des (perubahan hanya bila menggantikan fitur lain secara eksplisit).

### 5.4 Future Possibilities

- Notifikasi perubahan status (in-app, email, WhatsApp) dan pengingat SLA otomatis untuk admin.
- Tanda tangan elektronik tersertifikasi (BSrE) dan verifikasi publik berbasis sertifikat.
- Multi-desa/multi-tenant dengan kustomisasi jenis surat, kop, dan penandatangan per desa.
- Integrasi Disdukcapil/Data Terpadu Kesejahteraan Sosial untuk verifikasi identitas dan kelayakan bansos.
- PWA/offline untuk wilayah dengan koneksi terbatas dan aplikasi mobile warga.
- Ekspor laporan (CSV/PDF) dan analitik tren lanjutan (waktu proses per jenis layanan, musim pengajuan).
- Pendaftaran akun warga mandiri dengan verifikasi identitas, serta pengelolaan akun admin dan master data lewat UI.
- Daftar tunggu bansos, kalender hari libur untuk SLA, dan SLA yang dapat dikonfigurasi per jenis layanan.
- Kanal pengaduan publik anonim (setelah kajian privasi & penyalahgunaan).

---

## Lampiran A — Kepatuhan Guidebook AXIS 2026 & Pemetaan Penilaian

### A.1 Checklist Kebutuhan Guidebook

| Ketentuan Guidebook | Bagaimana LADESA Memenuhinya | Bukti / Lokasi |
| --- | --- | --- |
| Kategori B: pengajuan layanan, persetujuan berjenjang, pemantauan status transparan | Empat layanan dengan alur Warga → Admin RT → Admin RW → Admin Pusat; timeline, SLA, audit trail, portal publik | 2.4–2.10 |
| Frontend HTML/CSS/JS, framework bebas; data JSON lokal/browser/API | React + Vite + TypeScript + Tailwind; data via Supabase (API/database) | 4.2 |
| Live deployment publik | Deploy Vercel/Netlify dengan SPA rewrite; URL final diuji Incognito | 4.2, 5.1 |
| Fitur inti berfungsi nyata hulu–hilir | 4 modul end-to-end + RPC transisi + cetak surat + QR + portal publik + dasbor | 2.5–2.10, 4.5, 4.11 |
| Data contoh | Seed Supabase: desa, wilayah, warga, pengajuan lintas status, program, aset, audit | Lampiran B |
| Desain responsif desktop & smartphone | Layout responsif 360–1440 px; navigasi drawer/bottom nav; tabel → kartu | 2.3, 2.13, T-15 |
| Pengguna dapat menyelesaikan alur utama dengan data contoh | Akun demo + data seed + README langkah uji | Lampiran B, A.2 |
| Navigasi keyboard & fokus terlihat | US-21, T-15, audit Lighthouse Accessibility | 2.12, 2.13, 4.11 |
| Formulir: validasi & umpan balik jelas | Validasi klien+DB, error inline + ringkasan, `aria-live`, loading/empty/error | US-06, US-22, 4.9–4.10 |
| Kepatuhan lisensi | Semua library open source (MIT/ISC/OFL) & atribusi di README; tidak ada aset tanpa izin | 2.13, 5.3 |
| Dokumen ringkasan PDF 3–5 halaman | Disusun dari PRD: identitas tim, kategori, masalah, target pengguna, alur, rancangan layar, teknologi, screenshot desktop & seluler, tautan demo/repo/video, hasil uji | A.3 |
| Repo GitHub publik dengan `submission-template` | README mengikuti 11 bagian template: ringkasan, kategori, fitur, teknologi, alur, cara menjalankan, pengujian, tautan, akun demo (tanpa kredensial), tim, lisensi | 4.2, A.2 |
| Video demo ≤ 3 menit (bukan slideshow) | Rekaman layar aplikasi live: masalah → solusi → simulasi 4 alur + verifikasi publik + dasbor → manfaat | A.3 |
| Akun demo dikirim lewat kanal resmi/privat | Tombol masuk cepat tersedia; kredensial dikirim via form/WhatsApp panitia, tidak di README publik | 4.4, 5.3 |
| Semua tautan dapat dibuka Incognito selama penilaian | Uji rilis T-18 dan checklist Lampiran B guidebook | 4.11, 5.1 |

### A.2 Pemetaan ke Bobot Penilaian

| Aspek (Bobot) | Bagaimana LADESA Menjawab | Bukti Utama |
| --- | --- | --- |
| **Fungsionalitas & Implementasi (35%)** | Empat alur berfungsi penuh; transisi tervalidasi & atomik; penomoran surat, QR, kuota, ketersediaan aset; validasi formulir; keadaan loading/empty/error; kode TypeScript tertata & komponen reusable | 2.4–2.10, 4.5, 4.11 |
| **Analisis & Perancangan Sistem (30%)** | PRD dengan problem statement, personas, use case, user story & acceptance criteria, IA/sitemap, model data, RLS, matriks uji; keputusan produk terlacak dari wawancara | Seluruh dokumen; 2.1–2.12, 4.3–4.11, Lampiran B |
| **UI/UX & Responsivitas (20%)** | Bahasa Indonesia sederhana; alur 3 langkah utama (ajukan–proses–pantau); desain konsisten hijau-mint+amber; aksesibilitas keyboard/fokus/kontras; umpan balik jelas; mobile-first | 2.3, 2.12 (US-21/22), 2.13, 4.10 |
| **Inovasi, Manfaat & Kelayakan (15%)** | Diferensiasi dari kompetitor: 4 layanan setara dalam satu mesin approval, SLA per tahap, audit trail terlihat warga, portal publik dengan QR/kode resi/statistik, dasbor beban kerja; layak diadopsi desa karena tanpa server kustom & memakai layanan terkelola; scalable via RLS/RPC | 1.6, 2.9–2.10, 4.1–4.9, 5.4 |

### A.3 Rancangan Luaran Non-Aplikasi

**Dokumen Ringkasan PDF (3–5 halaman, Lampiran A guidebook):**
1. Halaman 1: identitas tim, kategori B, judul LADESA, ringkasan masalah & solusi, target pengguna (4 persona ringkas), tautan live/repo/video.
2. Halaman 2: alur pengguna (diagram 2.4 + ringkasan 4 modul), rancangan layar & alasan desain (hierarki visual, aksesibilitas, responsif), arsitektur singkat + teknologi.
3. Halaman 3: tangkapan layar desktop & seluler (warga, admin, publik).
4. Halaman 4: hasil uji fungsional & RLS ringkas, daftar fitur utama, diferensiasi/inovasi, dampak & kelayakan.
5. Halaman 5 (bila perlu): lampiran akun demo **tanpa kata sandi** (kata sandi dikirim terpisah via kanal resmi), atribusi/lisensi, tautan dan cara mencoba. Pastikan jumlah halaman akhir **tepat 3–5**.

**Video Demo (maksimal 3 menit):** 0:00–0:20 masalah nyata; 0:20–0:45 solusi & kategori; 0:45–2:20 simulasi live: ajukan surat → approval RT (masuk cepat) → RW → Pusat → surat bernomor + QR + verifikasi publik; singgung pengaduan/bansos/aset dan dasbor; 2:20–2:45 SLA, audit trail, transparansi publik, manfaat; 2:45–3:00 tautan/kredit. Rekaman layar aplikasi nyata, narasi/teks jelas, unggah YouTube/Google Drive publik atau unlisted.

---

## Lampiran B — Rencana Data Demo

### B.1 Profil Desa & Wilayah (fiktif)

- **Desa Sumbermakmur**, Kecamatan Sukamaju, Kabupaten Cendana (seluruh nama fiktif; bukan desa nyata).
- **RW 01**: RT 001, RT 002. **RW 02**: RT 003, RT 004.
- Penanda tangan surat: Kepala Desa Sumbermakmur (nama fiktif ter-seed; dapat diubah sebelum seed final).

### B.2 Akun Demo (email fiktif)

| Peran | Nama (fiktif) | Email | Wilayah | Akses Cepat |
| --- | --- | --- | --- | --- |
| Warga | Budi Santoso | `warga1@ladesa.demo` | RT 001 / RW 01 | Tombol masuk cepat |
| Warga (uji isolasi) | Siti Aminah | `warga2@ladesa.demo` | RT 003 / RW 02 | Daftar akun demo |
| Admin RT | Andi Pratama | `admin.rt001@ladesa.demo` | RT 001 | Tombol masuk cepat |
| Admin RT (uji isolasi) | Dewi Lestari | `admin.rt003@ladesa.demo` | RT 003 | Daftar akun demo |
| Admin RW | Rina Wulandari | `admin.rw01@ladesa.demo` | RW 01 | Tombol masuk cepat |
| Admin RW (uji isolasi) | Agus Salim | `admin.rw02@ladesa.demo` | RW 02 | Daftar akun demo |
| Admin Pusat | Suryadi | `admin.pusat@ladesa.demo` | Seluruh desa | Tombol masuk cepat |

- Kata sandi: dibuat saat seeding, **tidak ditulis di PRD/README publik**, dikirim ke panitia melalui kanal pengumpulan resmi. Tombol masuk cepat di halaman login memakai kredensial akun demo yang sama.
- Semua nama, email, NIK (16 digit dummy), alamat, dan nomor kontak adalah fiktif dan hanya untuk demonstrasi.

### B.3 Komposisi Seed Data

| Data | Jumlah Minimum | Variasi yang Wajib Ada |
| --- | --- | --- |
| `rw` / `rt` | 2 RW / 4 RT | Seluruh wilayah B.1 |
| `profiles` warga | 12 (3 per RT) | 2 di antaranya memiliki akun login (B.2) |
| `jenis_surat` | 6 | SKD, SKTM, SKU, SPN, SKL, SKCK sesuai 2.5 |
| `surat_pengajuan` | 12–16 | `menunggu_rt`, `menunggu_rw`, `menunggu_pusat`, `revisi`, `disetujui` (dengan nomor & kode verifikasi contoh untuk demo QR), `ditolak`, `dibatalkan`; minimal 1 item terlambat & 1 mendekati tenggat |
| `pengaduan` | 8–10 | Berbagai kategori & status; minimal 1 dengan foto; 1 selesai dengan tanggapan lengkap; 1 terlambat |
| `bansos_program` | 2 | 1 buka dalam periode, 1 tutup/di luar periode; kuota & syarat terisi |
| `bansos_pendaftaran` | 8–10 | Mencakup semua status termasuk `disetujui`/`tersalurkan`; mendekati kuota untuk uji kuota |
| `aset` | 6–8 | Berbagai kategori (tenda, kursi, sound system, proyektor, alat masak, alat olahraga); ada stok 0/nonaktif untuk uji |
| `peminjaman_aset` | 8–10 | Status beragam; ada irisan tanggal untuk uji ketersediaan; 1 `dipinjam` melewati `tanggal_selesai` |
| `audit_log` | Untuk setiap pengajuan seed | Linimasa konsisten dengan status & timestamp; dibangkitkan bersama seed |

- **Timestamp relatif:** `submitted_at`, `stage_entered_at`, dan waktu audit dihitung relatif terhadap waktu seed (mis. tahap aktif dimulai 30 jam lalu untuk Pusat → tepat waktu; 46 jam lalu → mendekati; 60 jam lalu → terlambat) sehingga indikator SLA selalu dapat didemonstrasikan kapan pun seed dijalankan.
- **Seed idempoten:** `npm run seed` mengosongkan tabel domain (sesuai urutan FK) lalu mengisi ulang; dijalankan sebelum penilaian dan tersedia instruksi di README. Skrip memerlukan `SUPABASE_SERVICE_ROLE_KEY` hanya di lingkungan lokal/CLI.
- **Alur demo README (ringkas):** 1) buka beranda publik & statistik; 2) masuk cepat Warga → ajukan surat → lihat kode resi & status; 3) keluar, masuk cepat Admin RT → setujui; 4) Admin RW → setujui; 5) Admin Pusat → setujui → cetak surat & pindai QR → verifikasi publik; 6) lacak via kode resi di `/lacak`; 7) ulangi singkat untuk pengaduan/bansos/aset; 8) buka dasbor Admin Pusat (SLA, beban kerja, rata-rata waktu, tingkat persetujuan).

---

## Lampiran C — Glosarium

| Istilah | Arti |
| --- | --- |
| **Admin RT / Admin RW** | Perangkat wilayah yang memproses pengajuan pada tahap RT/RW sesuai wilayahnya |
| **Admin Pusat** | Peran gabungan operator desa + kepala desa: keputusan akhir, kelola program bansos & aset, penomoran surat |
| **Audit trail** | Riwayat tindakan yang tidak dapat diubah (pelaku, peran, waktu, aksi, catatan) |
| **Kode resi** | Kode unik pengajuan untuk pelacakan publik tanpa data pribadi (`LDS-{modul}-{YYMM}-{6}`) |
| **Kode verifikasi** | Kode unik keabsahan surat (`VRF-XXXX-XXXX`) yang dibaca dari QR atau diketik manual |
| **Revisi** | Permintaan admin agar warga memperbaiki pengajuan; setelah dikirim, kembali ke tahap peminta |
| **RLS** | Row Level Security PostgreSQL/Supabase — membatasi baris data yang dapat diakses per pengguna |
| **RPC** | Fungsi basis data Supabase yang dipanggil aplikasi; di LADESA menjadi gerbang transisi status |
| **SLA** | Service Level Agreement — target waktu tiap tahap (RT 24 jam, RW 24 jam, Pusat 48 jam) dengan indikator |
| **SPA** | Single Page Application (React) yang berjalan di browser |
| **WIB** | Waktu Indonesia Barat (Asia/Jakarta, UTC+7) untuk seluruh tampilan waktu |

---

## Lampiran D — Referensi

**Kompetisi**
- AXIS 2026 — Guidebook Resmi Peserta & halaman resmi: https://axis-competition.github.io/axis-2026/guidebook.html dan https://axis-competition.github.io/axis-2026/ (diakses 22 Desember 2026).
- Template submission: https://github.com/axis-competition/submission-template (diakses 22 Desember 2026).

**Kompetitor & literatur (diakses 22 Desember 2026)**
- SIRAGA — "Pengembangan Sistem Informasi Persuratan Berbasis Web untuk Meningkatkan Pelayanan Administrasi Desa", JPI Unila: https://doi.org/10.23960/jpi.v7n1.333
- SIVADES / SistemDesa.id: https://sistemdesa.id ; https://sistemdesa.id/fitur/pelayanan
- Mandala (Padika.Net): https://padika.net/produk/mandala
- SiDesa (Timacodecraft): https://timacodecraft.com/blog/sidesa-transformasi-digital-desa
- OpenSID — wiki perbandingan: https://github.com/OpenSID/OpenSID/wiki/Perbandingan-OpenSID-dengan-Sideka-NG
- OpenSID — Layanan Mandiri: https://github.com/OpenSID/OpenSID/wiki/Menggunakan-Layanan-Mandiri
- OpenSID — issue #7895 (kelompok pengguna): https://github.com/OpenSID/OpenSID/issues/7895
- OpenSID — issue #3304 (persyaratan surat): https://github.com/OpenSID/OpenSID/issues/3304
- Desapedia — website desa profesional & informatif: https://desapedia.com/cara-membangun-website-desa-profesional-dan-informatif-panduan-lengkap-smart-village
- SIMSA Sriwidadi — alasan website desa sulit berkembang: https://sriwidadi.simsa.id/artikel/2024/11/11/10-alasan-website-desa-sulit-berkembang
- Jurnal JUILMU — tinjauan layanan publik desa berbasis web: https://jurnal.yayasanyutapendidikancerdas.com/index.php/juilmu/article/view/216
- Global Abdimas — pengajuan surat online & persetujuan kepala desa: https://doi.org/10.51577/globalabdimas.v5i2.819
- Bestcloud — multi-level approval & transparansi: https://bestcloud.co.id/multi-level-approval-system-transparansi

**Regulasi & standar**
- Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.
- WCAG 2.1 (W3C) sebagai target pedoman aksesibilitas.
- Dokumentasi Supabase (Auth, Row Level Security, RPC, Storage): https://supabase.com/docs

---

*Dokumen ini disusun berdasarkan wawancara keputusan produk dengan pengguna pada 22 Desember 2026 dan disetujui untuk menjadi acuan implementasi LADESA. Perubahan lingkup harus dicatat sebagai revisi PRD.*
