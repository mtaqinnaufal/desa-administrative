# AGENTS.md — Aturan Kerja LADESA

Semua agent (Track A & Track B) WAJIB membaca file ini lebih dulu.

## 1. Sumber kebenaran (urutan prioritas)

1. `docs/CONTRACT.md` — nama rute, tipe, signature RPC, format error, pembagian file. **Menang** untuk penamaan & signature.
2. `docs/plans/2026-12-22-ladesa-prd.md` — perilaku produk, aturan bisnis, teks & UE. **Menang** untuk perilaku. JANGAN baca seluruh file (110 KB); baca hanya subbagian yang ditunjuk task prompt.
3. `docs/plans/dev-split.md` — urutan task, gate, alur merge.
4. `docs/status/track-a.md` & `docs/status/track-b.md` — progres & blocker terbaru (baca dulu tiap sesi, ~12 baris).

## 2. Aturan hemat token

- Satu task = satu sesi agent baru = satu branch = satu PR. Jangan lanjutkan sesi panjang; mulai sesi baru dengan prompt task berikutnya.
- Jangan tempel PRD/isi file ke prompt. Cukup sebut path + bagian PRD. Agent membaca sendiri via `grep` lalu `read` dengan `offset/limit` (contoh: `grep -n "^### 2.5" docs/plans/2026-12-22-ladesa-prd.md`).
- Baca hanya: `AGENTS.md`, `docs/CONTRACT.md`, dua file status, bagian PRD di task prompt, dan file kode yang terkait task (`grep` dulu).
- Jangan dump file penuh atau log panjang di jawaban akhir. Laporkan: file diubah, hasil cek (ringkas), keputusan/blocker.
- Commit kecil dan sering. Update `docs/status/track-{a|b}.md` di akhir task (maks 12 baris).
- Selesaikan task sesuai prompt. Jangan menambah fitur di luar prompt; catat ide di status sebagai "usulan" bila perlu.

## 3. Kepemilikan file (jangan edit file track lain)

**Track A** memiliki:
- `supabase/**`, `scripts/**`
- `src/types/database.types.ts`
- `src/features/surat/**`, `src/features/bansos/**`, `src/features/verifikasi/**`, `src/features/dasbor-pusat/**`
- `docs/testing/**` (bukti uji RLS/backend)

**Track B** memiliki:
- `package.json`, lockfile, `vite.config.*`, `tsconfig*.json`, `tailwind.*`, `postcss.config.*`, `eslint.config.*`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css` / `src/styles/**`
- `.github/**`, `vercel.json`, `public/_redirects`, `.env.example`, `.gitignore`, `README.md`
- `src/app/**`, `src/components/**`, `src/layouts/**`, `src/lib/**`, `src/types/domain.ts`
- `src/features/auth/**`, `src/features/publik/**`, `src/features/pengaduan/**`, `src/features/aset/**`, `src/features/dasbor-warga/**`, `src/features/antrean-admin/**`

**Aturan bersama**
- Track A TIDAK mengedit `package.json`/file shared B. Butuh dependency/komponen shared → tulis di status + minta ke Track B.
- Track B menambahkan dependency yang dibutuhkan Track A sesuai `docs/CONTRACT.md` (§9).
- Setiap fitur yang punya rute membuat `src/features/<fitur>/routes.tsx` (lihat CONTRACT §4). Router B otomatis memuatnya; tidak ada edit router terpusat.
- Perubahan `docs/CONTRACT.md`: perubahan aditif boleh di PR yang sama (catat di status). Perubahan breaking/rename WAJIB disepakati kedua orang dulu.
- `docs/plans/**`, `AGENTS.md`, `docs/status/track-*.md` boleh diedit pemiliknya masing-masing; PRD tidak diubah tanpa persetujuan manusia.

## 4. Stack & konvensi

- React + Vite + TypeScript strict, Tailwind CSS, React Router (`createBrowserRouter`), TanStack Query v5, React Hook Form + Zod, lucide-react, recharts, qrcode, sonner (toast).
- Supabase: Auth email+password, Postgres + RLS, RPC `SECURITY DEFINER`, Storage privat `pengaduan-foto`.
- **Baca** data domain: `supabase.from(...).select(...)` (RLS membatasi baris). **Tulis/transisi**: HANYA lewat RPC (kecuali upload foto ke Storage & skrip seed lokal).
- Jangan pernah `INSERT/UPDATE/DELETE` langsung ke tabel domain dari frontend. Jangan pernah memakai service role key di kode frontend/`VITE_*`.
- Bahasa UI: Indonesia. Waktu tampil WIB (`Asia/Jakarta`); DB `timestamptz` UTC. Tanggal dari DB `date` dibiarkan `YYYY-MM-DD`.
- Error RPC berformat `KODE|Pesan`; tampilkan ke pengguna lewat `extractErrorMessage` (CONTRACT §5).
- Aksesibilitas: label eksplisit, fokus terlihat, dialog Esc + focus trap, tombol punya `type="button"` kecuali submit, status tidak hanya warna, `aria-live` untuk error/sukses. Responsif 360–1440 px tanpa horizontal scroll.
- Tidak ada `alert()/confirm()` browser untuk alur utama; pakai komponen Dialog/ConfirmDialog + toast.
- Teks data fiktif (Desa Sumbermakmur) — jangan menambah data pribadi nyata.

## 5. Alur Git & PR

1. `git checkout main && git pull`
2. `git checkout -b a/<nn>-<slug>` atau `b/<nn>-<slug>` sesuai task.
3. Kerjakan, commit (`feat(surat): ...`, `fix(bansos): ...`, `chore: ...`).
4. Sebelum PR: `git fetch origin && git rebase origin/main` (selesaikan konflik; jika konflik di file track lain, koordinasi).
5. Jalankan cek wajib (bagian 6), update status file, lalu push & buka PR ke `main`.
6. Jangan push langsung ke `main`. PR di-merge (Squash) oleh pembuatnya setelah CI hijau; wajib minta review manusia untuk perubahan `supabase/migrations/**` (RLS/skema), `src/app/**`, `package.json`, `docs/CONTRACT.md`. Setelah merge, kabari track lain (terutama bila membuka blocker).
7. Jangan commit `.env`, `.env.local`, kunci rahasia, atau kredensial asli.

## 6. Definition of Done (sebelum buka PR)

- [ ] Semua scope task prompt selesai; tidak ada TODO menggantung di fitur yang diklaim selesai.
- [ ] `npm run lint` lulus, `npm run typecheck` lulus, `npm run build` lulus, `npm run test` lulus.
- [ ] Track A: `npm run test:rls` lulus terhadap database ter-seed (tempel ringkasan PASS/FAIL di PR; jika env DB tidak tersedia, tulis blocker di status).
- [ ] Keadaan loading/empty/error + tombol coba lagi ada di halaman baru.
- [ ] Formulir: validasi klien + pesan error per field/ringkasan, tidak mengirim data invalid.
- [ ] Responsif dicek minimal 360 px & 1440 px; navigasi keyboard pada alur baru.
- [ ] `docs/status/track-{a|b}.md` diperbarui (format §7).
- [ ] PR body berisi: ringkasan, file utama, hasil cek, catatan integrasi/kontrak, screenshot (untuk perubahan UI).

## 7. Format status file (maks 12 baris)

```md
# Status Track A
- Task terakhir: A2 — PR #12 (merged 22 Des 18:40)
- Selesai: RPC surat/pengaduan/bansos/aset + statistik; seed + test:rls lulus 24/24
- Berikutnya: A3 Surat + verifikasi (butuh B2/B3 merged)
- Blocker: butuh `ApprovalPanel` & `withShell` dari Track B (B2/B3)
- Kontrak berubah: tidak
- Catatan integrasi: `statistik_dasbor()` mengembalikan `terlambat_aktif` & `aktivitas_terbaru`; ui memakai field itu
```

## 8. Perintah penting

- `npm run dev`, `npm run build`, `npm run typecheck`, `npm run lint`, `npm run test`
- `npm run seed` (butuh `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DEMO_PASSWORD` di `.env.local`)
- `npm run test:rls` (butuh DB ter-seed + `SUPABASE_URL`, `SUPABASE_ANON_KEY`? gunakan `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` atau `SUPABASE_URL`/`SUPABASE_ANON_KEY`, lihat `scripts/`; `DEMO_PASSWORD`)
- Migrasi: file SQL berurutan di `supabase/migrations/`; terapkan dengan `npm run db:push` (butuh `npx supabase link --project-ref <ref>` sekali) atau tempel berurutan di Supabase SQL Editor bila CLI bermasalah.
- Setelah migrasi berubah, Track A regenerasi `src/types/database.types.ts` (CLI `supabase gen types typescript --linked > src/types/database.types.ts` atau tulis manual sesuai skema).

## 9. Jika ragu / kontrak kurang

- Jangan mengarang field/endpoint baru yang dipakai lintas track. Pilih implementasi lokal di folder fitur sendiri bila hanya internal.
- Butuh tambahan dari track lain: tulis di `docs/status` + kirim pesan singkat ke manusia/track terkait; lanjutkan bagian lain yang tidak terblokir.
- Jangan mengubah `docs/CONTRACT.md` sendirian untuk perubahan breaking.
