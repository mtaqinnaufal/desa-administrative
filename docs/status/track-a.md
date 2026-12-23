# Status Track A
- Task terakhir: A1 — Fondasi DB, RLS, Storage, seed, uji RLS dasar (belum PR)
- Selesai: 10 migrasi `supabase/migrations/` (enum, wilayah + 6 jenis surat, 12 tabel, helper RLS, bucket privat `pengaduan-foto`), `scripts/seed.ts`, `scripts/test-rls.ts`, `src/types/database.types.ts` manual, `supabase/config.toml`
- Validasi lokal: lint (0 error, 5 warning lama B), typecheck, build, test 9/9 lulus; parser PostgreSQL OK; PGlite menjalankan 10/10 migrasi + 18/18 cek RLS baca/tulis lulus
- Berikutnya: A2 — RPC domain, publik, statistik + perluasan uji RLS (butuh migrasi A1 diterapkan ke Supabase)
- Blocker: `.env.local` belum tersedia dan kredensial Supabase belum ada, jadi `npm run db:push`, `npm run seed`, `npm run test:rls` ke DB hosted belum dijalankan
- Kontrak berubah: tidak
- Catatan integrasi: `jenis_surat.field_schema` berbentuk `{ fields: [{ key, label, type, required, minLength?, maxLength?, min?, max?, integer?, options?, pattern?, maxToday?, defaultFromProfile? }] }`; `template_body` memakai placeholder `{{key}}`, `{{nama_lengkap}}`, `{{nik}}`, `{{alamat}}`
- Catatan integrasi: seed mengisi 17 profil (12 warga + 5 admin; 10 warga tanpa akun auth), 14 surat, 9 pengaduan, 2 program/10 pendaftaran bansos, 7 aset/10 peminjaman, 121 audit; foto contoh hanya berupa `foto_path` tanpa objek fisik
- Catatan: Admin RT 002/004 tidak punya akun demo, sehingga audit seed di wilayah itu memakai `actor_id=null` + `actor_nama` placeholder
