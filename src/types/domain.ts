export type UserRole = 'warga' | 'admin_rt' | 'admin_rw' | 'admin_pusat'
export type JenisLayanan = 'surat' | 'pengaduan' | 'bansos' | 'aset'
export type Tahap = 'rt' | 'rw' | 'pusat'

export type StatusDasar = 'menunggu_rt' | 'menunggu_rw' | 'menunggu_pusat' | 'revisi' | 'ditolak' | 'dibatalkan'
export type StatusSurat = StatusDasar | 'disetujui'
export type StatusPengaduan = StatusDasar | 'selesai'
export type StatusBansos = StatusDasar | 'disetujui' | 'tersalurkan'
export type StatusAset = StatusDasar | 'disetujui' | 'dipinjam' | 'dikembalikan'
export type StatusLayanan = StatusSurat | StatusPengaduan | StatusBansos | StatusAset

export type SuratKode = 'SKD' | 'SKTM' | 'SKU' | 'SPN' | 'SKL' | 'SKCK'
export type PengaduanKategori = 'Infrastruktur' | 'Kebersihan & Lingkungan' | 'Pelayanan Publik' | 'Keamanan & Ketertiban' | 'Sosial & Kesejahteraan' | 'Lainnya'
export type BansosKategori = 'Sembako' | 'Pendidikan' | 'Kesehatan' | 'Bencana/Darurat' | 'Lainnya'
export type AsetKategori = 'Tenda & Perlengkapan Acara' | 'Furnitur' | 'Elektronik & Sound System' | 'Alat Masak' | 'Alat Olahraga' | 'Lainnya'
export type AsetKondisi = 'Baik' | 'Rusak ringan' | 'Rusak berat'

export type AksiAdmin = 'setujui' | 'minta_revisi' | 'tolak'
export type AksiAdminRpc = AksiAdmin
export type JenisPengajuan = 'surat' | 'pengaduan' | 'bansos' | 'aset'
export type SlaLevel = 'tepat' | 'mendekati' | 'terlambat' | 'tidak_aktif'

export interface Rw { id: string; kode: string; nama: string }
export interface Rt { id: string; rw_id: string; kode: string; nama: string }

export interface Profile {
  id: string; nama_lengkap: string; nik: string; alamat: string;
  rt_id: string | null; rw_id: string | null; role: UserRole; no_hp: string | null; created_at: string;
  rt?: Pick<Rt, 'kode' | 'nama'> | null; rw?: Pick<Rw, 'kode' | 'nama'> | null;
}

export interface JenisSurat {
  kode: SuratKode; nama: string; deskripsi: string; field_schema: unknown; persyaratan: string[];
}

export interface SuratPengajuan {
  id: string; kode_resi: string; warga_id: string; jenis_surat_kode: SuratKode;
  status: StatusSurat; return_stage: Tahap | null; data: Record<string, unknown>;
  stage_entered_at: string; submitted_at: string;
  nomor_surat: string | null; kode_verifikasi: string | null; tanggal_terbit: string | null;
  created_at: string; updated_at: string;
}
export interface Pengaduan {
  id: string; kode_resi: string; warga_id: string; kategori: PengaduanKategori;
  judul: string; deskripsi: string; patokan_lokasi: string | null; foto_path: string | null;
  status: StatusPengaduan; return_stage: Tahap | null; stage_entered_at: string; submitted_at: string;
  created_at: string; updated_at: string;
}
export interface BansosProgram {
  id: string; nama: string; kategori: BansosKategori; deskripsi: string; syarat: string[];
  kuota: number; periode_mulai: string; periode_selesai: string; dibuka: boolean;
  created_by: string | null; created_at: string; updated_at: string;
}
export interface BansosPendaftaran {
  id: string; kode_resi: string; program_id: string; warga_id: string;
  alasan: string; penghasilan: number; tanggungan: number; kondisi_khusus: string | null;
  status: StatusBansos; return_stage: Tahap | null; stage_entered_at: string; submitted_at: string;
  tanggal_penyaluran: string | null; catatan_penyaluran: string | null;
  created_at: string; updated_at: string;
}
export interface Aset {
  id: string; nama: string; kategori: AsetKategori; deskripsi: string;
  stok_total: number; kondisi: AsetKondisi; aktif: boolean; created_at: string; updated_at: string;
}
export interface PeminjamanAset {
  id: string; kode_resi: string; aset_id: string; warga_id: string;
  jumlah: number; tanggal_mulai: string; tanggal_selesai: string; keperluan: string;
  status: StatusAset; return_stage: Tahap | null; stage_entered_at: string; submitted_at: string;
  tanggal_ambil: string | null; tanggal_kembali: string | null; catatan_kondisi_kembali: string | null;
  created_at: string; updated_at: string;
}
export interface AuditLog {
  id: number; jenis_layanan: JenisLayanan; pengajuan_id: string;
  actor_id: string | null; actor_peran: string; actor_nama: string | null;
  aksi: string; tahap: Tahap | null; catatan: string | null; created_at: string;
}
export interface KetersediaanAset {
  stok_total: number; terpakai: number; tersedia: number; aktif: boolean;
}
