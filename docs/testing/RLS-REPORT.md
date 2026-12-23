# Laporan Pengujian Backend, RLS, Konkurensi & Integritas Alur (`RLS-REPORT.md`)

Pengujian dijalankan terhadap basis data Supabase ter-seed menggunakan skrip otomatis [`scripts/test-rls.ts`](../../scripts/test-rls.ts) (`npm run test:rls`) serta verifikasi statis (`lint`, `typecheck`, `test`, `build`).

## Ringkasan Eksekusi

| Pemeriksaan | Hasil | Keterangan |
| --- | --- | --- |
| `npm run seed` | **PASS** | `rw=2`, `rt=4`, `profiles=17`, `jenis_surat=6`, `surat_pengajuan=14`, `pengaduan=9`, `bansos_program=2`, `bansos_pendaftaran=10`, `aset=7`, `peminjaman_aset=10`, `audit_log=119`, `nomor_surat_counter=2` |
| `npm run test:rls` | **346 PASS, 0 FAIL** | Mencakup isolasi RLS 4 peran + anon, blokir tulis langsung, Storage privat, alur RPC 4 modul, konkurensi surat/bansos/aset, eskalasi peran/wilayah, input publik aneh/kosong, dan rekonsiliasi statistik |
| `npm run lint` | **PASS** | 0 error (5 warning `react-refresh/only-export-components` bawaan file Track B) |
| `npm run typecheck` | **PASS** | `tsc --noEmit` lulus tanpa error |
| `npm run test` | **20/20 PASS** | 4 file uji Vitest (`dasbor-pusat/utils`, `surat/schema`, `bansos/schema`, `lib/shared`) |
| `npm run build` | **PASS** | Build produksi Vite + TypeScript selesai |

## Matriks Kasus Uji Kunci (T-02 … T-13)

| ID | Skenario | Peran | Hasil | Bukti Singkat |
| --- | --- | --- | --- | --- |
| T-02 | Isolasi antar-warga & blokir tulis langsung | Warga 1, Warga 2 | **PASS** | Warga 1 hanya membaca profil & pengajuannya sendiri; `SELECT` surat Warga 2 = 0 baris; `kirim_revisi` & `batalkan_pengajuan` ke pengajuan Warga 2 ditolak `AKSES_DITOLAK`; `INSERT`/`UPDATE`/`DELETE` langsung ke 4 tabel pengajuan & `audit_log` ditolak; `UPDATE` kolom `role`/`rt_id` pada `profiles` ditolak. |
| T-03 | Isolasi wilayah Admin RT (RT 001 vs RT 003) | Admin RT 001, Admin RT 003 | **PASS** | Masing-masing hanya melihat profil warga & pengajuan/audit di RT-nya (`SELECT` lintas RT = 0 baris); percobaan `aksi_surat`, `aksi_pengaduan`, `aksi_bansos`, `aksi_peminjaman` lintas RT ditolak `AKSES_DITOLAK`; `kelola_program_bansos` ditolak `AKSES_DITOLAK`. |
| T-04 | Isolasi wilayah Admin RW (RW 01 vs RW 02) | Admin RW 01, Admin RW 02 | **PASS** | Masing-masing hanya melihat profil warga & pengajuan/audit di RW-nya (`SELECT` lintas RW = 0 baris); percobaan aksi lintas RW atau memproses tahap RT/Pusat ditolak `AKSES_DITOLAK`; `kelola_aset` ditolak `AKSES_DITOLAK`. |
| T-05 | Akses anon tabel dasar, RPC privat, & Storage | Anon | **PASS** | `SELECT` ke 12 tabel domain ditolak/0 baris; RPC privat (`statistik_dasbor`, `statistik_wilayah`, `ketersediaan_aset`, `ajukan_surat`) ditolak; `createSignedUrl`, `list`, `upload`, dan `remove` pada bucket `pengaduan-foto` ditolak dan objek fixture tetap utuh. |
| T-06 | Verifikasi surat publik & input aneh/kosong | Anon | **PASS** | Kode valid mengembalikan `jenis_kode`, `nomor_surat`, `tanggal_terbit`, `desa`, `nama_disamarkan` (`B*** S******`) tanpa NIK/alamat/nama asli; normalisasi spasi & huruf kecil berhasil; kode salah, `""`, `"   "`, `null`, 500 karakter, pola SQL injection, dan XSS aman mengembalikan `{ ditemukan: false }`. |
| T-07 | Lacak kode resi 4 modul & input aneh/kosong | Anon | **PASS** | Mengembalikan `jenis_layanan`, `kode_resi`, `status`, dan `linimasa` hanya dengan field `aksi,tahap,waktu` (tanpa pelaku/catatan/PII); normalisasi spasi & huruf kecil berhasil; kode acak, kosong, `null`, 500 karakter, pola SQL injection, dan XSS aman mengembalikan `{ ditemukan: false }`. |
| T-08 | Alur surat, revisi, tolak, batal, & konkurensi nomor surat | Warga, RT, RW, Pusat | **PASS** | Revisi RT→kirim ulang warga→RT→RW→Pusat terbit menghasilkan `DS-SM/SKU/{tahun}/0001`, `VRF-XXXX-XXXX`, tanggal WIB, dan 6 entri audit berurutan; surat kedua `/0002`; batal/tolak sesuai aturan; **dua approval Pusat bersamaan** (`Promise.all`) pada surat `SKD` menghasilkan 2 `nomor_surat` dan 2 `kode_verifikasi` unik tanpa bentrok. |
| T-09 | Pengaduan: validasi foto, tanggapan wajib, & privasi Storage | Warga, RT, RW, Pusat, Anon | **PASS** | `foto_path` di luar folder `{uid}/` ditolak; `setujui`/`minta_revisi`/`tolak` tanpa catatan atau < 10 karakter ditolak `CATATAN_WAJIB`; `selesai` setelah Pusat setujui; signed URL foto hanya berhasil untuk pemilik, RT/RW wilayah terkait, dan Pusat (ditolak untuk anon, Warga 2, RT 003, RW 02). |
| T-10 | Bansos: program tutup, daftar ganda, kuota 1, & konkurensi Pusat | Warga, RT, RW, Pusat | **PASS** | Daftar ke program tutup ditolak `PENDAFTARAN_DITUTUP`; daftar ganda ditolak `SUDAH_MENDAFTAR`; `program_bansos_program` terkunci `PROGRAM_TERKUNCI` setelah ada pendaftar; `catat_penyaluran_bansos` mengisi tanggal WIB; kuota 1 menolak approval kedua (`KUOTA_PENUH`); **dua approval Pusat bersamaan** (`Promise.all`) hanya meloloskan 1 (`disetujui`) dan menolak 1 (`KUOTA_PENUH`), total penerima ≤ kuota. |
| T-11 | Aset: ketersediaan, irisan tanggal, siklus, & konkurensi stok | Warga, RT, RW, Pusat | **PASS** | `ketersediaan_aset` akurat sebelum/sesudah disetujui dan kembali tersedia setelah `dikembalikan`; jumlah > stok/tanggal lalu/aset nonaktif ditolak; `tandai_dikembalikan` tanpa catatan memadai ditolak `CATATAN_WAJIB`; **dua approval Pusat bersamaan** (`Promise.all`) pada stok 1 hanya meloloskan 1 (`disetujui`) dan menolak 1 (`STOK_TIDAK_CUKUP`), total alokasi ≤ 1. |
| T-12 | SLA & jeda revisi | Sistem / DB | **PASS** | Perhitungan persentase SLA pada `statistik_wilayah` dan `statistik_dasbor` (`mendekati_tenggat` >75–100%, `terlambat` >100%) cocok 100% dengan evaluasi `stage_entered_at` terhadap durasi tahap (`rt=24j`, `rw=24j`, `pusat=48j`); item `revisi` tidak dihitung menunggu. |
| T-13 | Rekonsiliasi statistik publik, wilayah, & dasbor Pusat | Anon, RT, RW, Pusat | **PASS** | `statistik_publik` (`per_modul`, `total`, `rata_rata_jam`, `tingkat_persetujuan`, `pengaduan_per_kategori`), `statistik_wilayah` (5 akun admin), dan `statistik_dasbor` (`kpi`, `beban_kerja` + `rata_rata_respons_jam`, `tren_30_hari`, `distribusi_status`, `terlambat_aktif`, `aktivitas_terbaru`) 100% cocok dengan hitungan langsung dari tabel & `audit_log`. |

## Catatan Pembersihan & Seed Ulang

- Skrip `scripts/test-rls.ts` membersihkan seluruh fixture sementara di blok `finally` (`cleanup()`): menghapus baris uji di 4 tabel transaksi, `audit_log` terkait, aset/program bansos uji, objek fixture Storage, serta memulihkan snapshot `nomor_surat_counter`.
- `scripts/seed.ts` bersifat idempoten: mengosongkan tabel domain sesuai urutan FK lalu mengisi ulang data demo Desa Sumbermakmur (termasuk variasi status `menunggu_*`, `revisi`, `ditolak`, `dibatalkan`, contoh SLA tepat waktu/mendekati/terlambat, serta 2 surat terbit ber-QR).
- Perintah menjalankan ulang dari awal:

```powershell
npm run seed
npm run test:rls
```

## Perbaikan Terkait di Task A6

- `src/features/surat/print.css`: menambahkan aturan `body.surat-cetak-mode .print-sheet header { display: block !important; }` agar kop surat di dalam lembar cetak A4 tidak ikut tersembunyi oleh selector `body.surat-cetak-mode header` saat dicetak.
- `scripts/test-rls.ts`: menambahkan uji konkurensi surat (`Promise.all`), uji eskalasi kolom `profiles` (`role`, `rt_id`) dan eskalasi peran/tahap via RPC, uji `list`/`upload`/`remove` anon pada Storage, serta uji input publik aneh/kosong/normalisasi untuk `verifikasi_surat` dan `lacak_pengajuan`.
