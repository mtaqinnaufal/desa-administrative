# Status Track B
- Task terakhir: B10 — poles detail UI lintas peran di cabang `b/10-polish-detail`
- Selesai: perataan/kepadatan kartu layanan, rail horizontal berfungsi, pemolesan ikon dan status bantuan sosial/empty state/timeline/profil, serta tombol pemindai QR kamera pada halaman verifikasi
- QR: pemindaian memakai `@zxing/browser` yang dimuat saat diminta; input manual tetap tersedia dan kondisi tanpa kamera/izin menampilkan petunjuk. Uji browser tanpa perangkat kamera hanya memvalidasi fallback, bukan pembacaan QR aktual
- Cek: typecheck lulus; lint 0 error (4 warning Fast Refresh lama); build lulus; test 20/20 lulus
- QA responsif: beranda diuji 1440 dan 360 px; rail panah menggeser kartu; tidak ada overflow horizontal. Halaman verifikasi diuji pada browser tanpa kamera dan fallback terlihat
- Kontrak berubah: tidak
- Blocker: perlu uji kamera/QR fisik dan review manusia untuk perubahan `src/app/NotFoundPage.tsx` sebelum merge; PR belum dibuat
