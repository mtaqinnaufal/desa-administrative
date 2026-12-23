# Bukti Validasi Lokal — Task A1 (Fondasi DB, RLS, Storage, Seed)

## Sudah dijalankan

| Cek | Hasil |
| --- | --- |
| `npm run lint` | lulus, 0 error (5 warning Fast Refresh bawaan Track B) |
| `npm run typecheck` | lulus |
| `npm run build` | lulus |
| `npm run test` | lulus 9/9 |
| Parser PostgreSQL (`pgsql-parser`) untuk 10 file migrasi | 10/10 OK |
| PGlite (Postgres WASM) menerapkan 10/10 migrasi dengan stub skema Supabase | 10/10 APPLIED; master `rw=2`, `rt=4`, `jenis_surat=6`, bucket `pengaduan-foto=1` |
| Pengecekan RLS di PGlite (scope warga/RT/RW/Pusat, tolak tulis langsung, audit log, update profil) | 18/18 PASS |

## Belum dijalankan (blocker lingkungan)

- `.env.local` belum ada; kredensial Supabase (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DEMO_PASSWORD`) belum tersedia.
- `npm run db:push` belum dijalankan ke proyek Supabase hosted (Docker daemon lokal tidak aktif).
- `npm run seed` dan `npm run test:rls` terhadap DB hosted belum dijalankan.

## Langkah setelah kredensial tersedia

1. Salin `.env.example` menjadi `.env.local` lalu isi kredensial proyek Supabase.
2. Tautkan proyek sekali: `npx supabase link --project-ref <project-ref>`.
3. Terapkan migrasi berurutan: `npm run db:push` (alternatif: tempel 10 file di `supabase/migrations/` berurutan di SQL Editor).
4. Jalankan `npm run seed`.
5. Jalankan `npm run test:rls` dan tempel ringkasan PASS/FAIL di PR.
6. Regenerasi tipe bila perlu: `npm run db:types`.
