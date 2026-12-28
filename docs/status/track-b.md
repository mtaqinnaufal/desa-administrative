# Status Track B
- Task terakhir: B15 — akses pemindai surat di navbar publik (`b/15-akses-pemindai`), sesudah PR #27.
- Selesai: tautan Pindai QR Surat di navbar mulai lebar 768 px, menu ponsel, dan footer. Tetap ke /verifikasi.
- Cek: lint 0 error (4 warning lama), typecheck, build, dan test 27/27 lulus. Chromium 360–1440 px, keyboard, gambar QR dan verifikasi surat seed berhasil.
- Bukti: [desktop](track-b/pindai/desktop.png), [ponsel](track-b/pindai/ponsel.png).
- Integrasi: kamera dan gambar milik Track A sudah masuk melalui PR #27. Pengujian memakai kamera virtual, belum ponsel fisik.
- Cek terpisah tsc -p tsconfig.app.json masih mendeteksi 6 error lama pada bansos dan lib/auth.tsx.
- Kontrak berubah: tidak. Blocker: tidak ada.
- Sebelumnya: B14 logo Leckerli One (PR #26), B13 portal dan ruang kerja (PR #25).
