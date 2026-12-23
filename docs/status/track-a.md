# Status Track A
- Task terakhir: A3 — Modul Surat end-to-end + halaman verifikasi publik (branch `a/03-surat-verifikasi`)
- Selesai: `src/features/surat/**` (`/app/surat`, `/app/surat/baru`, `/app/surat/:id`, `/app/surat/:id/cetak`, `/admin/surat/:id`, `/pusat/surat`) & `src/features/verifikasi/**` (`/verifikasi`, `/verifikasi/:kode`)
- Cek: `npm run lint` (0 error, 5 warning lama B), `npm run typecheck`, `npm run test` (13/13), `npm run build`, `npm run test:rls` (318 PASS, 0 FAIL) lulus
- Berikutnya: A4 — Modul Bansos end-to-end (`/app/bansos*`, `/admin/bansos/:id`, `/pusat/bansos*`)
- Blocker: tidak ada
- Kontrak berubah: tidak
- Catatan integrasi: `/app/surat/:id/cetak` mengizinkan `warga` dan admin berwenang (RLS tetap membatasi) agar tautan cetak dari `/admin/surat/:id` berfungsi; `@media print` menyembunyikan chrome `RoleShell` melalui class `body.surat-cetak-mode`
- Catatan integrasi: `Penanda tangan` cetak surat diambil dinamis dari `layanan_publik().desa.penandatangan`; QR memakai `VITE_PUBLIC_BASE_URL` dengan fallback `window.location.origin`
