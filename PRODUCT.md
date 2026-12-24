# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Warga Desa Sumbermakmur (fiktif) yang mengajukan surat, pengaduan, bansos, dan peminjaman aset; Admin RT/RW yang memverifikasi pengajuan wilayahnya; Admin Pusat yang memutus tahap akhir, mengelola program bansos dan katalog aset, serta memantau SLA dan beban kerja. Pengunjung publik memeriksa layanan, program, aset, keabsahan surat, dan status pengajuan lewat kode resi tanpa login.

## Product Purpose

Portal layanan administrasi desa terpadu yang memungkinkan warga mengajukan empat jenis layanan, memantau status dan linimasa secara transparan, sementara petugas memproses alur persetujuan berjenjang RT → RW → Pusat dengan SLA dan jejak audit. Sukses berarti warga bisa menyelesaikan urusan desa tanpa datang berulang dan prosesnya dapat diawasi.

## Positioning

Satu alur persetujuan berjenjang yang sama untuk surat, pengaduan, bansos, dan aset; status, tenggat SLA, dan linimasa dapat dilacak publik lewat kode resi, sementara data pribadi tetap tertutup di balik RLS dan RPC. Data desa bersifat simulasi fiktif (Desa Sumbermakmur, Kec. Sukamaju, Kab. Cendana).

## Operating Context

Dipakai di ponsel dan desktop oleh warga serta petugas desa. Semua data domain dibaca lewat Supabase `select` dengan RLS dan diubah hanya lewat RPC `SECURITY DEFINER`; waktu tampil WIB (`Asia/Jakarta`); bahasa UI Indonesia. Rute dan perilaku mengikuti `docs/CONTRACT.md` dan `docs/plans/2026-12-22-ladesa-prd.md`.

## Capabilities and Constraints

Empat modul (surat 6 jenis, pengaduan + foto, bansos, peminjaman aset), alur persetujuan RT/RW/Pusat dengan revisi/tolak/batal, SLA, audit trail, verifikasi surat via QR/kode, lacak resi publik, dasbor wilayah dan dasbor analitik Pusat, akun demo dengan tombol masuk cepat. Redesign tidak boleh mengubah, menambah, atau menghapus fitur, rute, alur, maupun data. Stack React + Vite + TypeScript strict + Tailwind CSS v4 + React Router + TanStack Query + RHF/Zod + Recharts + Supabase.

## Brand Commitments

Nama LADESA dipertahankan. Warna utama hijau dan biru dilarang sebagai skema utama. Animasi wajib ditambahkan dengan tetap menghormati `prefers-reduced-motion`. Data fiktif tidak boleh diganti dengan data pribadi nyata.

## Evidence on Hand

Repo `D:\ProjectWorkspace\LADESA`: kode fitur lengkap, `docs/plans/2026-12-22-ladesa-prd.md`, `docs/CONTRACT.md`, seed data fiktif Supabase. Tidak ada aset foto/logo resmi; ilustrasi harus dibuat dari material visual yang tersedia atau dirender sebagai komponen.

## Product Principles

- Kejelasan status dan langkah berikutnya selalu lebih penting daripada dekorasi.
- Transparansi publik tanpa membuka data pribadi.
- Satu bahasa visual untuk publik, warga, dan petugas; peran berbeda, sistem sama.
- Aksi penting (setujui, tolak, revisi, keluar) harus terasa disengaja dan dapat dipulihkan.
- Kredibilitas instansi desa dipertahankan lewat kerapian tipografi, kontras, dan konsistensi.

## Accessibility & Inclusion

Target WCAG AA: kontras teks 4.5:1, fokus keyboard terlihat, skip link, dialog Esc + focus trap, label eksplisit, status tidak hanya warna, `aria-live` untuk error/sukses, responsif 360–1440 px tanpa horizontal scroll, dukungan `prefers-reduced-motion`.
