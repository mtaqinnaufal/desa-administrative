# Status Track A
- Task terakhir: A6 — QA backend, uji konkurensi, bukti RLS, & perbaikan print (`a/06-qa-backend`)
- Selesai: perluasan `scripts/test-rls.ts` (346 PASS, 0 FAIL), laporan `docs/testing/RLS-REPORT.md`, perbaikan kop surat pada `src/features/surat/print.css`
- Cek: `npm run seed`, `npm run test:rls` (346/346), `npm run lint` (0 error, 5 warning lama B), `npm run typecheck`, `npm run test` (20/20), `npm run build` lulus
- Berikutnya: Selesai semua task Track A (A1–A6); siap PR & integrasi final
- Blocker: tidak ada
- Kontrak berubah: tidak
- Catatan integrasi: ditemukan 5 warning lint `react-refresh/only-export-components` pada `src/app/guards.tsx` dan `routes.tsx` milik Track B (tidak diubah oleh Track A)
