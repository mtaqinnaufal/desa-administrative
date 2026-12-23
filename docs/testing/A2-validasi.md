# Bukti Validasi — Task A2 (RPC Domain, Publik, Statistik)

## Hasil cek

| Cek | Hasil |
| --- | --- |
| `supabase db push` migrasi 12–18 ke hosted `prgnobrmwhsqkkhkison` | 7/7 APPLIED (total 18/18 migrasi) |
| `npm run seed` | lulus, komposisi tetap (17 profil, 14 surat, 9 pengaduan, 10 pendaftaran bansos, 7 aset, 10 peminjaman, 119 audit) |
| `npm run test:rls` | **318 PASS, 0 FAIL** |
| `npm run lint` | 0 error (5 warning Fast Refresh bawaan Track B) |
| `npm run typecheck` | lulus |
| `npm run build` | lulus |
| `npm run test` | 9/9 lulus |

## Cakupan `scripts/test-rls.ts` (tambahan A2)

- Transisi bahagia via RPC untuk 4 modul (surat SKU/SKD, pengaduan, bansos, peminjaman aset) termasuk siklus lanjutan `catat_penyaluran_bansos`, `tandai_dipinjam`, `tandai_dikembalikan`.
- Validasi payload: field wajib/konfirmasi surat, tanggal lahir masa depan, foto_path folder pemohon, alasan bansos, jumlah/tanggal/keperluan peminjaman, aset nonaktif, program tertutup.
- Isolasi wilayah: Admin RT 003 vs RT 001, Admin RW 02 vs RW 01, serta warga lain tidak bisa revisi/batal; warga/anon ditolak memanggil RPC aksi/statistik.
- Catatan wajib: minta revisi/tolak surat, seluruh aksi pengaduan, penyaluran/pengembalian; batas panjang ditolak.
- Kuota & stok: program kuota 1 menolak approval berikutnya (`KUOTA_PENUH`), dua approval Pusat bersamaan via `Promise.all` hanya meloloskan satu; dua approval peminjaman bersamaan hanya mengalokasikan satu stok (`STOK_TIDAK_CUKUP`).
- Nomor surat `DS-SM/SKU/{tahun}/0001` dan `/0002` unik & berurutan; kode resi & kode verifikasi unik berformat baku; linimasa audit surat/pengaduan konsisten.
- Publik: `verifikasi_surat` (nama disamarkan, tanpa NIK/alamat), `lacak_pengajuan` 4 modul (tanpa pelaku/catatan), `layanan_publik`, `program_bansos_publik`, `aset_publik`, `statistik_publik`; payload publik dicek bebas PII.
- Rekonsiliasi angka `statistik_publik`, `statistik_dasbor` (KPI per modul, total, beban kerja + rata-rata respons, tren 30 hari, distribusi status, terlambat aktif, aktivitas terbaru), dan `statistik_wilayah` untuk 5 akun admin dengan hitungan langsung dari tabel & audit.
- Cleanup fixture di akhir + restore snapshot `nomor_surat_counter`; `npm run seed` dijalankan ulang setelah test untuk baseline bersih.

## Catatan

- Migrasi 17 memperbaiki perbandingan `text = jenis_layanan` (cast `::text`) di `statistik_dasbor`.
- Migrasi 18 menambah tie-break deterministik (`stage_entered_at`, `jenis_layanan`, `id`) pada urutan `terlambat_aktif`.
- `npm run db:push` di CLI memerlukan `supabase link` (butuh `supabase login`/access token). Workaround yang dipakai: `npx supabase db push --db-url "$env:SUPABASE_DB_URL" --include-all --skip-vault --yes`; `.temp/project-ref` lokal juga sudah diisi agar CLI mengenali project ref.
