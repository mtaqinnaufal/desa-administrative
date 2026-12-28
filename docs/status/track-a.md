# Status Track A
- Task terakhir: A7 — pemindai QR verifikasi surat (`a/07-pemindai-surat`).
- Selesai: kamera bertahan saat bingkai kosong, membaca URL cetak atau kode VRF, melepas kamera saat keluar, pilihan gambar lokal dan input manual.
- Cek: lint 0 error (4 warning lama), typecheck, build dan 27 tes lulus. Cek tsc khusus aplikasi tersisa 6 error lama di bansos dan lib/auth.tsx.
- Chromium build produksi: 360/1440, kamera virtual, QR seed, foto, izin ditolak, tutup saat izin tertunda, coba lagi dan manual lulus. Belum diuji di ponsel fisik.
- Bukti: [halaman](../testing/pemindai/ponsel.png), [hasil](../testing/pemindai/hasil.png).
- RLS: belum dijalankan ulang. Hanya DB hosted bersama tersedia; skrip menghapus dan menulis ulang counter nomor surat. A6 terakhir 346/346.
- Kontrak berubah: tidak. RPC publik verifikasi_surat tetap dipanggil dengan kode saja.
- Integrasi B: tambahkan pintasan verifikasi di navigasi desktop ke /verifikasi.
