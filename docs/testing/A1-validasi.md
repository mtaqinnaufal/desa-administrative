# Bukti Validasi — Task A1 (Fondasi DB, RLS, Storage, Seeds)

## Hasil cek

| Cek | Hasil |
| --- | --- |
| `npm run lint` | lulus, 0 error (5 warning Fast Refresh bawaan Track B) |
| `npm run typecheck` | lulus |
| `npm run build` | lulus |
| `npm run test` | lulus 9/9 |
| `supabase db push` ke proyek hosted `prgnobrmwhsqkkhkison` | 11/11 migrasi APPLIED |
| `npm run seed` | lulus; dijalankan 2x berturut-turut (idempoten) |
| `npm run test:rls` terhadap DB hosted ter-seed | **132 PASS, 0 FAIL** |
| Parser PostgreSQL (`pgsql-parser`) | 10/10 file awal OK |
| PGlite (Postgres WASM) — migrasi awal + cek RLS sanitasi | 10/10 APPLIED; 18/18 PASS |

Komposisi seed hasil verifikasi: `rw=2`, `rt=4`, `profiles=17`, `jenis_surat=6`, `surat_pengajuan=14`, `pengaduan=9`, `bansos_program=2`, `bansos_pendaftaran=10`, `aset=7`, `peminjaman_aset=10`, `audit_log=119`, `nomor_surat_counter=2`.

## Catatan penerapan

- Migrasi 11 (`20261223000011_service_role_grants.sql`) ditambahkan setelah `db push` pertama karena proyek hosted menolak akses `service_role` ke tabel hasil `revoke` (seed sempat gagal `permission denied for table rw`). Migrasi memberi grant ke `service_role` untuk tabel, sequence, dan fungsi.
- `test:rls` mencakup: anon ditolak baca semua tabel domain & storage; isolasi Warga 1/2, RT 001/003, RW 01/02, serta akses penuh Pusat; profiling grid; tolak INSERT/UPDATE/DELETE langsung pada 4 tabel pengajuan + `audit_log`; `nomor_surat_counter` tidak terbaca langsung; policy Storage foto (pemilik, RT/RW sesuai wilayah, Pusat, anon ditolak).
- Fixture storage & baris uji dibersihkan di akhir; seed dijalankan ulang setelah test untuk meninggalkan DB dalam keadaan bersih.
- Kredensial ada di `.env.local` (git-ignored) dan tidak di-commit; `SUPABASE_DB_URL` hanya dipakai lokal untuk `db push`.

## Perintah ulang

```powershell
npm run seed
npm run test:rls
```
