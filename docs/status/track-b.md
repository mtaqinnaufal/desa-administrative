# Status Track B
- Task terakhir: B11 - set ikon LADESA, font hero, mockup surat, dan lifecycle pemindai QR (`b/11-icon-hero-scanner`)
- Selesai: ikon UI diganti SVG lokal (74 ikon; tidak ada import lucide di `src`); Archivo dipakai sebagai display, hero lebih restrained, mockup surat diperbesar
- QR: start-up punya timeout 7 detik, fallback izin/kamera, cleanup idempoten tertunda, dan stop/reset aman saat gagal; input manual tetap tersedia
- Cek: typecheck lulus; lint 0 error (4 warning Fast Refresh); build lulus (warning chunk besar dan annotation Zod); test 20/20 lulus
- QA visual/responsif dan uji klik tutup setelah kegagalan kamera belum dilakukan pada browser; QR fisik belum diuji
- Kontrak berubah: tidak (type `NavigationItem.icon` sekarang mengacu ke `IconName` lokal)
- Blocker: belum ada; belum commit/push/PR
