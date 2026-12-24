# Status Track B
- Task terakhir: B8 — redesign UI "Meja Desa" di cabang `b/08-redesign-tampilan` (belum PR)
- Selesai: token warna/font (Bricolage Grotesque + Archivo), BrandMark/VillageSeal/TumpalRule, komponen UI/workflow, PublicLayout, RoleShell, login, dasbor warga, antrean admin, dasbor pusat + chart, verifikasi, 404, favicon
- Cek: lint 0 error (4 warning Fast Refresh lama); typecheck lulus; test 20/20; build lulus (hanya warning ukuran bundle); `git diff --check` lulus
- QA visual (preview build, Playwright 1440/360): semua rute publik, `/app`, `/app/surat/baru`, `/admin`, `/admin/antrean`, `/pusat`, `/pusat/*`, detail surat, hasil verifikasi; tanpa horizontal overflow, console bersih
- A11y: skip-link, menu publik & drawer ponsel Esc + fokus kembali, dialog logout Esc, reduced-motion mematikan animasi, label/aria dipertahankan
- Shared: `package.json`/lock menambah font Bricolage Grotesque & Archivo, menghapus plus-jakarta-sans yang tak terpakai; `index.html` theme-color + favicon; `PRODUCT.md` baru
- Catatan: fitur, rute, alur, dan data tidak diubah; halaman fitur lama mewarisi token baru; `src/features/surat/**` tidak disentuh
- Kontrak berubah: tidak
- Blocker: tidak ada; PR belum dibuat
