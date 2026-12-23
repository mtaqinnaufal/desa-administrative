export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      aset: {
        Row: {
          id: string
          nama: string
          kategori: Database['public']['Enums']['aset_kategori']
          deskripsi: string
          stok_total: number
          kondisi: Database['public']['Enums']['aset_kondisi']
          aktif: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nama: string
          kategori: Database['public']['Enums']['aset_kategori']
          deskripsi: string
          stok_total: number
          kondisi?: Database['public']['Enums']['aset_kondisi']
          aktif?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nama?: string
          kategori?: Database['public']['Enums']['aset_kategori']
          deskripsi?: string
          stok_total?: number
          kondisi?: Database['public']['Enums']['aset_kondisi']
          aktif?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          id: number
          jenis_layanan: Database['public']['Enums']['jenis_layanan']
          pengajuan_id: string
          actor_id: string | null
          actor_peran: string
          actor_nama: string | null
          aksi: string
          tahap: Database['public']['Enums']['tahap'] | null
          catatan: string | null
          created_at: string
        }
        Insert: {
          id?: number
          jenis_layanan: Database['public']['Enums']['jenis_layanan']
          pengajuan_id: string
          actor_id?: string | null
          actor_peran: string
          actor_nama?: string | null
          aksi: string
          tahap?: Database['public']['Enums']['tahap'] | null
          catatan?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          jenis_layanan?: Database['public']['Enums']['jenis_layanan']
          pengajuan_id?: string
          actor_id?: string | null
          actor_peran?: string
          actor_nama?: string | null
          aksi?: string
          tahap?: Database['public']['Enums']['tahap'] | null
          catatan?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'audit_log_actor_id_fkey'
            columns: ['actor_id']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      bansos_pendaftaran: {
        Row: {
          id: string
          kode_resi: string
          program_id: string
          warga_id: string
          alasan: string
          penghasilan: number
          tanggungan: number
          kondisi_khusus: string | null
          status: Database['public']['Enums']['bansos_status']
          return_stage: Database['public']['Enums']['tahap'] | null
          stage_entered_at: string
          submitted_at: string
          tanggal_penyaluran: string | null
          catatan_penyaluran: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          kode_resi: string
          program_id: string
          warga_id: string
          alasan: string
          penghasilan: number
          tanggungan: number
          kondisi_khusus?: string | null
          status?: Database['public']['Enums']['bansos_status']
          return_stage?: Database['public']['Enums']['tahap'] | null
          stage_entered_at?: string
          submitted_at?: string
          tanggal_penyaluran?: string | null
          catatan_penyaluran?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          kode_resi?: string
          program_id?: string
          warga_id?: string
          alasan?: string
          penghasilan?: number
          tanggungan?: number
          kondisi_khusus?: string | null
          status?: Database['public']['Enums']['bansos_status']
          return_stage?: Database['public']['Enums']['tahap'] | null
          stage_entered_at?: string
          submitted_at?: string
          tanggal_penyaluran?: string | null
          catatan_penyaluran?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'bansos_pendaftaran_program_id_fkey'
            columns: ['program_id']
            referencedRelation: 'bansos_program'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'bansos_pendaftaran_warga_id_fkey'
            columns: ['warga_id']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      bansos_program: {
        Row: {
          id: string
          nama: string
          kategori: Database['public']['Enums']['bansos_kategori']
          deskripsi: string
          syarat: string[]
          kuota: number
          periode_mulai: string
          periode_selesai: string
          dibuka: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nama: string
          kategori: Database['public']['Enums']['bansos_kategori']
          deskripsi: string
          syarat?: string[]
          kuota: number
          periode_mulai: string
          periode_selesai: string
          dibuka?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nama?: string
          kategori?: Database['public']['Enums']['bansos_kategori']
          deskripsi?: string
          syarat?: string[]
          kuota?: number
          periode_mulai?: string
          periode_selesai?: string
          dibuka?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'bansos_program_created_by_fkey'
            columns: ['created_by']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      jenis_surat: {
        Row: {
          kode: string
          nama: string
          deskripsi: string
          field_schema: Json
          persyaratan: string[]
          template_body: string
        }
        Insert: {
          kode: string
          nama: string
          deskripsi: string
          field_schema: Json
          persyaratan?: string[]
          template_body: string
        }
        Update: {
          kode?: string
          nama?: string
          deskripsi?: string
          field_schema?: Json
          persyaratan?: string[]
          template_body?: string
        }
        Relationships: []
      }
      nomor_surat_counter: {
        Row: {
          jenis_surat_kode: string
          tahun: number
          terakhir: number
        }
        Insert: {
          jenis_surat_kode: string
          tahun: number
          terakhir?: number
        }
        Update: {
          jenis_surat_kode?: string
          tahun?: number
          terakhir?: number
        }
        Relationships: [
          {
            foreignKeyName: 'nomor_surat_counter_jenis_surat_kode_fkey'
            columns: ['jenis_surat_kode']
            referencedRelation: 'jenis_surat'
            referencedColumns: ['kode']
          },
        ]
      }
      peminjaman_aset: {
        Row: {
          id: string
          kode_resi: string
          aset_id: string
          warga_id: string
          jumlah: number
          tanggal_mulai: string
          tanggal_selesai: string
          keperluan: string
          status: Database['public']['Enums']['aset_status']
          return_stage: Database['public']['Enums']['tahap'] | null
          stage_entered_at: string
          submitted_at: string
          tanggal_ambil: string | null
          tanggal_kembali: string | null
          catatan_kondisi_kembali: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          kode_resi: string
          aset_id: string
          warga_id: string
          jumlah: number
          tanggal_mulai: string
          tanggal_selesai: string
          keperluan: string
          status?: Database['public']['Enums']['aset_status']
          return_stage?: Database['public']['Enums']['tahap'] | null
          stage_entered_at?: string
          submitted_at?: string
          tanggal_ambil?: string | null
          tanggal_kembali?: string | null
          catatan_kondisi_kembali?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          kode_resi?: string
          aset_id?: string
          warga_id?: string
          jumlah?: number
          tanggal_mulai?: string
          tanggal_selesai?: string
          keperluan?: string
          status?: Database['public']['Enums']['aset_status']
          return_stage?: Database['public']['Enums']['tahap'] | null
          stage_entered_at?: string
          submitted_at?: string
          tanggal_ambil?: string | null
          tanggal_kembali?: string | null
          catatan_kondisi_kembali?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'peminjaman_aset_aset_id_fkey'
            columns: ['aset_id']
            referencedRelation: 'aset'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'peminjaman_aset_warga_id_fkey'
            columns: ['warga_id']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      pengaduan: {
        Row: {
          id: string
          kode_resi: string
          warga_id: string
          kategori: Database['public']['Enums']['pengaduan_kategori']
          judul: string
          deskripsi: string
          patokan_lokasi: string | null
          foto_path: string | null
          status: Database['public']['Enums']['pengaduan_status']
          return_stage: Database['public']['Enums']['tahap'] | null
          stage_entered_at: string
          submitted_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          kode_resi: string
          warga_id: string
          kategori: Database['public']['Enums']['pengaduan_kategori']
          judul: string
          deskripsi: string
          patokan_lokasi?: string | null
          foto_path?: string | null
          status?: Database['public']['Enums']['pengaduan_status']
          return_stage?: Database['public']['Enums']['tahap'] | null
          stage_entered_at?: string
          submitted_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          kode_resi?: string
          warga_id?: string
          kategori?: Database['public']['Enums']['pengaduan_kategori']
          judul?: string
          deskripsi?: string
          patokan_lokasi?: string | null
          foto_path?: string | null
          status?: Database['public']['Enums']['pengaduan_status']
          return_stage?: Database['public']['Enums']['tahap'] | null
          stage_entered_at?: string
          submitted_at?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'pengaduan_warga_id_fkey'
            columns: ['warga_id']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          id: string
          nama_lengkap: string
          nik: string
          alamat: string
          rt_id: string | null
          rw_id: string | null
          role: Database['public']['Enums']['user_role']
          no_hp: string | null
          created_at: string
        }
        Insert: {
          id?: string
          nama_lengkap: string
          nik: string
          alamat: string
          rt_id?: string | null
          rw_id?: string | null
          role?: Database['public']['Enums']['user_role']
          no_hp?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          nama_lengkap?: string
          nik?: string
          alamat?: string
          rt_id?: string | null
          rw_id?: string | null
          role?: Database['public']['Enums']['user_role']
          no_hp?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_rt_id_fkey'
            columns: ['rt_id']
            referencedRelation: 'rt'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'profiles_rw_id_fkey'
            columns: ['rw_id']
            referencedRelation: 'rw'
            referencedColumns: ['id']
          },
        ]
      }
      rt: {
        Row: {
          id: string
          rw_id: string
          kode: string
          nama: string
        }
        Insert: {
          id?: string
          rw_id: string
          kode: string
          nama: string
        }
        Update: {
          id?: string
          rw_id?: string
          kode?: string
          nama?: string
        }
        Relationships: [
          {
            foreignKeyName: 'rt_rw_id_fkey'
            columns: ['rw_id']
            referencedRelation: 'rw'
            referencedColumns: ['id']
          },
        ]
      }
      rw: {
        Row: {
          id: string
          kode: string
          nama: string
        }
        Insert: {
          id?: string
          kode: string
          nama: string
        }
        Update: {
          id?: string
          kode?: string
          nama?: string
        }
        Relationships: []
      }
      surat_pengajuan: {
        Row: {
          id: string
          kode_resi: string
          warga_id: string
          jenis_surat_kode: string
          status: Database['public']['Enums']['surat_status']
          return_stage: Database['public']['Enums']['tahap'] | null
          data: Json
          stage_entered_at: string
          submitted_at: string
          nomor_surat: string | null
          kode_verifikasi: string | null
          tanggal_terbit: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          kode_resi: string
          warga_id: string
          jenis_surat_kode: string
          status?: Database['public']['Enums']['surat_status']
          return_stage?: Database['public']['Enums']['tahap'] | null
          data?: Json
          stage_entered_at?: string
          submitted_at?: string
          nomor_surat?: string | null
          kode_verifikasi?: string | null
          tanggal_terbit?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          kode_resi?: string
          warga_id?: string
          jenis_surat_kode?: string
          status?: Database['public']['Enums']['surat_status']
          return_stage?: Database['public']['Enums']['tahap'] | null
          data?: Json
          stage_entered_at?: string
          submitted_at?: string
          nomor_surat?: string | null
          kode_verifikasi?: string | null
          tanggal_terbit?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'surat_pengajuan_jenis_surat_kode_fkey'
            columns: ['jenis_surat_kode']
            referencedRelation: 'jenis_surat'
            referencedColumns: ['kode']
          },
          {
            foreignKeyName: 'surat_pengajuan_warga_id_fkey'
            columns: ['warga_id']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ajukan_peminjaman: {
        Args: { p_aset_id: string; p_data: Json }
        Returns: Json
      }
      ajukan_pengaduan: {
        Args: { p_data: Json }
        Returns: Json
      }
      ajukan_surat: {
        Args: { p_data: Json; p_jenis_kode: string }
        Returns: Json
      }
      aksi_bansos: {
        Args: { p_aksi: string; p_catatan?: string; p_id: string }
        Returns: Json
      }
      aksi_peminjaman: {
        Args: { p_aksi: string; p_catatan?: string; p_id: string }
        Returns: Json
      }
      aksi_pengaduan: {
        Args: { p_aksi: string; p_catatan?: string; p_id: string }
        Returns: Json
      }
      aksi_surat: {
        Args: { p_aksi: string; p_catatan?: string; p_id: string }
        Returns: Json
      }
      aset_publik: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      batalkan_pengajuan: {
        Args: { p_id: string; p_jenis: string }
        Returns: Json
      }
      catat_penyaluran_bansos: {
        Args: { p_catatan?: string; p_id: string; p_tanggal: string }
        Returns: Json
      }
      daftar_bansos: {
        Args: { p_data: Json; p_program_id: string }
        Returns: Json
      }
      kelola_aset: {
        Args: { p_data?: Json; p_id?: string; p_mode: string }
        Returns: Json
      }
      kelola_program_bansos: {
        Args: { p_data?: Json; p_id?: string; p_mode: string }
        Returns: Json
      }
      ketersediaan_aset: {
        Args: { p_aset_id: string; p_tanggal_mulai: string; p_tanggal_selesai: string }
        Returns: Json
      }
      kirim_revisi: {
        Args: { p_data: Json; p_id: string; p_jenis: string }
        Returns: Json
      }
      lacak_pengajuan: {
        Args: { p_kode: string }
        Returns: Json
      }
      layanan_publik: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      program_bansos_publik: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      statistik_dasbor: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      statistik_publik: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      statistik_wilayah: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tandai_dikembalikan: {
        Args: { p_catatan: string; p_id: string }
        Returns: Json
      }
      tandai_dipinjam: {
        Args: { p_id: string }
        Returns: Json
      }
      verifikasi_surat: {
        Args: { p_kode: string }
        Returns: Json
      }
    }
    Enums: {
      aset_kategori:
        | 'Tenda & Perlengkapan Acara'
        | 'Furnitur'
        | 'Elektronik & Sound System'
        | 'Alat Masak'
        | 'Alat Olahraga'
        | 'Lainnya'
      aset_kondisi: 'Baik' | 'Rusak ringan' | 'Rusak berat'
      aset_status:
        | 'menunggu_rt'
        | 'menunggu_rw'
        | 'menunggu_pusat'
        | 'revisi'
        | 'disetujui'
        | 'dipinjam'
        | 'dikembalikan'
        | 'ditolak'
        | 'dibatalkan'
      bansos_kategori: 'Sembako' | 'Pendidikan' | 'Kesehatan' | 'Bencana/Darurat' | 'Lainnya'
      bansos_status:
        | 'menunggu_rt'
        | 'menunggu_rw'
        | 'menunggu_pusat'
        | 'revisi'
        | 'disetujui'
        | 'tersalurkan'
        | 'ditolak'
        | 'dibatalkan'
      jenis_layanan: 'surat' | 'pengaduan' | 'bansos' | 'aset'
      pengaduan_kategori:
        | 'Infrastruktur'
        | 'Kebersihan & Lingkungan'
        | 'Pelayanan Publik'
        | 'Keamanan & Ketertiban'
        | 'Sosial & Kesejahteraan'
        | 'Lainnya'
      pengaduan_status:
        | 'menunggu_rt'
        | 'menunggu_rw'
        | 'menunggu_pusat'
        | 'revisi'
        | 'selesai'
        | 'ditolak'
        | 'dibatalkan'
      surat_status:
        | 'menunggu_rt'
        | 'menunggu_rw'
        | 'menunggu_pusat'
        | 'revisi'
        | 'disetujui'
        | 'ditolak'
        | 'dibatalkan'
      tahap: 'rt' | 'rw' | 'pusat'
      user_role: 'warga' | 'admin_rt' | 'admin_rw' | 'admin_pusat'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
