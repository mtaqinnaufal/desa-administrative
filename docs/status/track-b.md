# Status Track B
- Task terakhir: B4 — Pengaduan + dasbor warga; branch `b/04-pengaduan` (belum PR)
- Dependensi terverifikasi merged: B3 #3, A1 #4, A2 #8; kontrak tidak berubah
- Selesai lokal: daftar/form/detail/revisi/batal pengaduan, foto Storage privat + signed URL, admin & daftar Pusat dengan filter
- Selesai lokal: dasbor warga SELECT empat tabel RLS, ringkasan status, daftar revisi lintas modul dan pintasan layanan
- Uji: typecheck, test 9/9, build lulus; lint 0 error, 5 warning Fast Refresh yang sudah ada
- Smoke demo: dashboard dan daftar pengaduan warga/Pusat; lebar 360 & 1440 tanpa overflow; screenshot `docs/testing/b4-pengaduan-*.png`
- Blocker data: seed A1 mengisi `foto_path` contoh tetapi objek file tidak tersedia; signed URL gagal `NoSuchKey`; perlu seed/upload foto uji oleh Track A
- Belum diuji end-to-end: pengajuan baru (foto/tanpa foto), RPC revisi/batal dan alur approval tiga tahap; tidak ada aksi/tulis uji ke DB hosted
- Kontrak berubah: tidak; tidak mengedit file Track A
