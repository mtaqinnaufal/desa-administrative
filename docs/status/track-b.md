# Status Track B
- Task terakhir: B16 — hero lanskap penuh desa (`b/16-hero-lanskap`), sesudah PR #28.
- Selesai: ganti ilustrasi kartun dengan foto lanskap sawah terasering & gunung (`public/images/sumbermakmur-hero.webp`), hapus `pelayanan-desa.webp`, ubah hero `/` penuh satu layar dengan gradasi gelap kiri, keterangan lokasi + tombol Lihat Layanan, dan selaraskan panel `/masuk`.
- Cek: lint 0 error (4 warning lama), typecheck, build, test 27/27, dan `impeccable detect` lulus.
- Chromium: 360/768/1024/1280/1440/1920 px tanpa overflow & error console; tinggi hero tepat 1 viewport di 1280×720 dan 1440×900; tab pelacakan & `/masuk` dicek.
- Bukti: [desktop](track-b/hero/desktop.png), [ponsel](track-b/hero/ponsel.png), [masuk](track-b/hero/masuk.png).
- Cek terpisah `tsc -p tsconfig.app.json` lama tidak diubah.
- Kontrak berubah: tidak. Blocker: tidak ada.
- Sebelumnya: B15 akses pindai QR (PR #28), B14 logo Leckerli One (PR #26), B13 portal warga (PR #25).
