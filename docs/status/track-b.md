# Status Track B
- Task terakhir: B6 — Portal publik + antrean wilayah/Pusat; branch `b/06-publik-antrean` (belum PR)
- Selesai lokal: `/`, `/layanan`, `/bansos`, `/aset`, `/lacak` dan `/lacak/:kode` dengan RPC publik
- Selesai lokal: dasbor wilayah dan antrean RT/RW/Pusat; filter, pencarian, urut SLA, tautan detail modul
- Cek: typecheck, test 20/20, build lulus; lint 0 error, 4 warning Fast Refresh lama
- Belum diuji: smoke browser 360/1440, data seed hosted, screenshot desktop/mobile
- Blocker: tidak ada; A2 dan A5 sudah merged ke main
- Kontrak berubah: tidak
- Catatan integrasi: semua angka publik/wilayah diambil RPC; SELECT antrean mengikuti RLS dan embed pemohon
