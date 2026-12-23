# Status Track A
- Task terakhir: A5 — Dasbor Analitik Admin Pusat (`/pusat`, branch `a/05-dasbor-pusat`)
- Selesai: `src/features/dasbor-pusat/**` (KPI, ringkasan modul, tren 30 hari, distribusi status, beban kerja RT/RW, terlambat aktif, aktivitas terbaru, pintasan) + unit test
- Cek: `npm run lint` (0 error, 5 warning lama B), `npm run typecheck`, `npm run test` (20/20), `npm run build` lulus; verifikasi browser `/pusat` 1440px & 360px cocok data seed (`total=44`, `menunggu_pusat=6`, `terlambat_aktif=7`, `selesai=13`)
- Berikutnya: Selesai semua task Track A (A1–A5); siap integrasi B4–B6
- Blocker: tidak ada
- Kontrak berubah: tidak
- Catatan integrasi: `/pusat` memakai `statistik_dasbor()` & `withShell(['admin_pusat'], ...)`; pintasan ke `/pusat/antrean`, `/pusat/pengaduan`, `/pusat/aset` siap saat B4–B6 aktif
