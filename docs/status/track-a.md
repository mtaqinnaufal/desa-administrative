# Status Track A
- Task terakhir: A4 — Modul Bantuan Sosial (Bansos) end-to-end (branch `a/04-bansos`)
- Selesai: `src/features/bansos/**` (`/app/bansos`, `/app/bansos/:programId/daftar`, `/app/bansos/pengajuan/:id`, `/admin/bansos/:id`, `/pusat/bansos`, `/pusat/bansos/:programId`) + unit test schema
- Cek: `npm run lint` (0 error, 5 warning lama B), `npm run typecheck`, `npm run test` (17/17), `npm run build`, `npm run test:rls` (318 PASS, 0 FAIL) lulus
- Berikutnya: A5 — Dasbor Analitik Admin Pusat (`/pusat`)
- Blocker: tidak ada
- Kontrak berubah: tidak
- Catatan integrasi: Kuota & status buka/tutup program dibaca via `program_bansos_publik()`; penguncian ubah program di `/pusat/bansos` dicek dari jumlah pendaftaran (`bansos_pendaftaran`) dan ditegakkan RPC `kelola_program_bansos`
