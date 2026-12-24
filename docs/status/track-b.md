# Status Track B
- Task terakhir: B11 - set ikon LADESA, font hero, mockup surat, lifecycle pemindai QR, dan crash dashboard pusat (`b/11-icon-hero-scanner`)
- Selesai: ikon UI diganti SVG lokal (74 ikon; tidak ada import lucide di `src`); Archivo dipakai sebagai display, hero lebih restrained, mockup surat diperbesar
- QR: start-up punya timeout 7 detik, fallback izin/kamera, cleanup idempoten tertunda, dan stop/reset aman saat gagal; input manual tetap tersedia
- Cek: typecheck lulus; lint 0 error (4 warning Fast Refresh); build lulus (warning chunk besar dan annotation Zod); test 20/20 lulus
- Fix `/pusat`: tiga KPI dashboard masih merujuk ikon Lucide yang sudah dihapus saat migrasi; seluruh KPI kini memakai ikon SVG lokal.
- Cek terakhir: typecheck lulus; lint 0 error (4 warning Fast Refresh); test 20/20. `/pusat` terproteksi dan diarahkan ke `/masuk` bila belum login; uji konten setelah login admin pusat dan QR fisik belum dilakukan
- Kontrak berubah: tidak (type `NavigationItem.icon` sekarang mengacu ke `IconName` lokal)
- Blocker: fix crash `/pusat` perlu commit/push ke branch PR #23; review manusia tetap diperlukan untuk `src/app/NotFoundPage.tsx`
