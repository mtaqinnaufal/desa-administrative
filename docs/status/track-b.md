# Status Track B
- Task terakhir: B9 — revisi UI (hapus emblem/stempel/pil dekoratif berulang, semua navbar di atas, animasi reveal + rail kartu geser, login muat 1 layar desktop) di cabang `b/09-revisi-ui`
- Selesai: `VillageSeal`/`TumpalRule` dihapus dari brand; `Reveal` + `ScrollRail` baru; `Button` & CTA memakai radius `rounded-xl`; `PublicLayout` & `RoleShell` disatukan sebagai top navbar (sidebar/bottom-nav/drawer ponsel dihapus); login desktop ringkas dan urutan ponsel form-dulu; halaman publik/verifikasi/404 dirapikan; semua rute diaudit
- Cek: lint 0 error (4 warning Fast Refresh lama); typecheck lulus; build lulus; test 20/20 lulus; `git diff --check` lulus
- QA visual (Playwright 1440/1024/360, desktop & ponsel): beranda, layanan, bansos, aset, verifikasi, lacak, masuk, `/app`, `/app/surat`, `/app/surat/baru`, `/app/pengaduan`, `/app/pengaduan/baru`, `/app/bansos`, `/app/aset`, `/app/aset/baru`, `/admin`, `/admin/antrean`, `/pusat`, `/pusat/antrean`, `/pusat/surat`, `/pusat/pengaduan`, `/pusat/bansos`, `/pusat/aset` — tanpa overflow horizontal; login 1440/1366/1920 muat satu layar (1280x720 tinggi 761 px); rail kartu & menu ponsel berfungsi
- A11y: `Reveal`/rail menghormati `prefers-reduced-motion`, rail punya tombol panah + keyboard + region berlabel, menu ponsel Esc + fokus kembali, `inert` saat tertutup
- Catatan: rute, alur, data, dan kontrak tidak diubah; hanya tampilan/tata letak
- Kontrak berubah: tidak
- Blocker: butuh review manusia untuk perubahan `src/app/NotFoundPage.tsx` sebelum merge (AGENTS §5); PR belum dibuat
