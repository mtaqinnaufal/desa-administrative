import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { createClient } from '@supabase/supabase-js'

loadEnv({ path: resolve(process.cwd(), '.env.local') })

type JenisLayanan = 'surat' | 'pengaduan' | 'bansos' | 'aset'
type Tahap = 'rt' | 'rw' | 'pusat'
type Role = 'warga' | 'admin_rt' | 'admin_rw' | 'admin_pusat'

type WargaSeed = { id: string; nama_lengkap: string; rtKode: string; rwKode: string }
type AuditRow = {
  jenis_layanan: JenisLayanan
  pengajuan_id: string
  actor_id: string | null
  actor_peran: string
  actor_nama: string | null
  aksi: string
  tahap: Tahap | null
  catatan: string | null
  created_at: string
}
type EventSeed = { oleh: 'warga' | Tahap; aksi: string; h: number; catatan?: string | null }

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const demoPassword = process.env.DEMO_PASSWORD || process.env.VITE_DEMO_PASSWORD

if (!supabaseUrl || !serviceRoleKey || !demoPassword) {
  console.error('Variabel lingkungan belum lengkap: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEMO_PASSWORD (lihat .env.local).')
  process.exit(1)
}

const service = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const NOW = new Date()
const HOUR = 3_600_000
const ts = (hoursAgo: number) => new Date(NOW.getTime() - hoursAgo * HOUR).toISOString()

const wibFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const wibDate = (offsetDays = 0) => {
  const parts = wibFormatter.formatToParts(new Date(NOW.getTime() + offsetDays * 24 * HOUR))
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${pick('year')}-${pick('month')}-${pick('day')}`
}
const WIB_YEAR = wibDate(0).slice(0, 4)
const YYMM = `${wibDate(0).slice(2, 4)}${wibDate(0).slice(5, 7)}`

const RESI_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const suffixFor = (seed: number) => {
  let value = seed
  let out = ''
  for (let i = 0; i < 6; i += 1) {
    out = RESI_ALPHABET[value % RESI_ALPHABET.length] + out
    value = Math.floor(value / RESI_ALPHABET.length)
  }
  return out
}
const kodeResi = (prefix: 'SRT' | 'ADU' | 'BNS' | 'ASET', seed: number) => `LDS-${prefix}-${YYMM}-${suffixFor(seed)}`

const DEMO_USERS = [
  { email: 'warga1@ladesa.demo', nama: 'Budi Santoso', role: 'warga', rtKode: 'RT 001', rwKode: 'RW 01' },
  { email: 'warga2@ladesa.demo', nama: 'Siti Aminah', role: 'warga', rtKode: 'RT 003', rwKode: 'RW 02' },
  { email: 'admin.rt001@ladesa.demo', nama: 'Andi Pratama', role: 'admin_rt', rtKode: 'RT 001', rwKode: 'RW 01' },
  { email: 'admin.rt003@ladesa.demo', nama: 'Dewi Lestari', role: 'admin_rt', rtKode: 'RT 003', rwKode: 'RW 02' },
  { email: 'admin.rw01@ladesa.demo', nama: 'Rina Wulandari', role: 'admin_rw', rtKode: null, rwKode: 'RW 01' },
  { email: 'admin.rw02@ladesa.demo', nama: 'Agus Salim', role: 'admin_rw', rtKode: null, rwKode: 'RW 02' },
  { email: 'admin.pusat@ladesa.demo', nama: 'Suryadi', role: 'admin_pusat', rtKode: null, rwKode: null },
] as const satisfies readonly {
  email: string
  nama: string
  role: Role
  rtKode: string | null
  rwKode: string | null
}[]

const EXTRA_WARGA = [
  { key: 'ahmad', nama: 'Ahmad Fauzi', rtKode: 'RT 001', rwKode: 'RW 01' },
  { key: 'nurlaila', nama: 'Nurlaila', rtKode: 'RT 001', rwKode: 'RW 01' },
  { key: 'joko', nama: 'Joko Susilo', rtKode: 'RT 002', rwKode: 'RW 01' },
  { key: 'wati', nama: 'Wati Rahayu', rtKode: 'RT 002', rwKode: 'RW 01' },
  { key: 'slamet', nama: 'Slamet Riyadi', rtKode: 'RT 002', rwKode: 'RW 01' },
  { key: 'rudi', nama: 'Rudi Hartono', rtKode: 'RT 003', rwKode: 'RW 02' },
  { key: 'yuliana', nama: 'Yuliana Putri', rtKode: 'RT 003', rwKode: 'RW 02' },
  { key: 'hendra', nama: 'Hendra Gunawan', rtKode: 'RT 004', rwKode: 'RW 02' },
  { key: 'marlina', nama: 'Marlina', rtKode: 'RT 004', rwKode: 'RW 02' },
  { key: 'taufik', nama: 'Taufik Hidayat', rtKode: 'RT 004', rwKode: 'RW 02' },
] as const

const CLEAR_STEPS = [
  ['audit_log', 'id'],
  ['peminjaman_aset', 'id'],
  ['bansos_pendaftaran', 'id'],
  ['pengaduan', 'id'],
  ['surat_pengajuan', 'id'],
  ['aset', 'id'],
  ['bansos_program', 'id'],
  ['nomor_surat_counter', 'jenis_surat_kode'],
  ['profiles', 'id'],
] as const

async function listAllAuthUsers() {
  const users: { id: string; email?: string | null }[] = []
  let page = 1
  while (true) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw new Error(`Gagal membaca daftar akun: ${error.message}`)
    users.push(...data.users)
    if (data.users.length < 1000) break
    page += 1
  }
  return users
}

async function ensureDemoUsers() {
  const existing = await listAllAuthUsers()
  const existingByEmail = new Map<string, { id: string }>()
  for (const user of existing) {
    if (user.email) existingByEmail.set(user.email.toLowerCase(), { id: user.id })
  }

  const ids = new Map<string, string>()
  for (const demo of DEMO_USERS) {
    const email = demo.email.toLowerCase()
    const current = existingByEmail.get(email)
    if (current) {
      const { data, error } = await service.auth.admin.updateUserById(current.id, {
        password: demoPassword,
        email_confirm: true,
        user_metadata: { nama_lengkap: demo.nama },
      })
      if (error || !data.user) throw new Error(`Gagal memperbarui akun ${email}: ${error?.message ?? 'tidak diketahui'}`)
      ids.set(email, data.user.id)
    } else {
      const { data, error } = await service.auth.admin.createUser({
        email,
        password: demoPassword,
        email_confirm: true,
        user_metadata: { nama_lengkap: demo.nama },
      })
      if (error || !data.user) throw new Error(`Gagal membuat akun ${email}: ${error?.message ?? 'tidak diketahui'}`)
      ids.set(email, data.user.id)
    }
  }
  return ids
}

async function fetchMaster() {
  const [rwResult, rtResult, jenisResult] = await Promise.all([
    service.from('rw').select('id, kode'),
    service.from('rt').select('id, kode'),
    service.from('jenis_surat').select('kode'),
  ])
  if (rwResult.error) throw new Error(`Gagal membaca rw: ${rwResult.error.message}`)
  if (rtResult.error) throw new Error(`Gagal membaca rt: ${rtResult.error.message}`)
  if (jenisResult.error) throw new Error(`Gagal membaca jenis_surat: ${jenisResult.error.message}`)

  const rwByKode = new Map((rwResult.data ?? []).map((row) => [row.kode as string, row.id as string]))
  const rtByKode = new Map((rtResult.data ?? []).map((row) => [row.kode as string, row.id as string]))
  if (rwByKode.size < 2 || rtByKode.size < 4 || (jenisResult.data ?? []).length < 6) {
    throw new Error('Data master wilayah/jenis_surat belum lengkap. Terapkan migrasi supabase/migrations terlebih dahulu (npm run db:push).')
  }
  return { rwByKode, rtByKode }
}

async function clearDomainTables() {
  for (const [table, column] of CLEAR_STEPS) {
    const { error } = await service.from(table).delete().not(column, 'is', null)
    if (error) throw new Error(`Gagal mengosongkan ${table}: ${error.message}`)
  }
}

async function insertRows(table: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return
  const { error } = await service.from(table).insert(rows)
  if (error) throw new Error(`Gagal mengisi ${table}: ${error.message}`)
}

const alamatWarga = (rtKode: string, rwKode: string, index: number) =>
  `Jl. Melati No. ${index}, ${rtKode} / ${rwKode}, Desa Sumbermakmur`
const alamatAdmin = (role: Role, rtKode: string | null, rwKode: string | null) => {
  if (role === 'admin_pusat') return 'Kantor Desa Sumbermakmur, Dusun Krajan'
  return `Balai ${rtKode ?? rwKode}, Desa Sumbermakmur`
}

const dataSKD = (keperluan: string, alamat: string, lama: number) => ({
  keperluan,
  alamat_domisili: alamat,
  lama_menetap_tahun: lama,
  konfirmasi_persyaratan: true,
})
const dataSKTM = (keperluan: string, penghasilan: number, tanggungan: number, pekerjaan: string) => ({
  keperluan,
  penghasilan_bulanan: penghasilan,
  jumlah_tanggungan: tanggungan,
  status_pekerjaan: pekerjaan,
  konfirmasi_persyaratan: true,
})
const dataSKU = (nama: string, jenis: string, alamat: string, lama: number, karyawan: number) => ({
  nama_usaha: nama,
  jenis_usaha: jenis,
  alamat_usaha: alamat,
  lama_usaha_tahun: lama,
  jumlah_karyawan: karyawan,
  konfirmasi_persyaratan: true,
})
const dataSPN = (nama: string, nik: string, alamat: string, tanggal: string, tempat: string) => ({
  nama_calon_pasangan: nama,
  nik_calon: nik,
  alamat_calon: alamat,
  tanggal_rencana_akad: tanggal,
  tempat_akad: tempat,
  konfirmasi_persyaratan: true,
})
const dataSKL = (
  nama: string,
  jenisKelamin: string,
  tanggal: string,
  tempat: string,
  ayah: string,
  ibu: string,
) => ({
  nama_anak: nama,
  jenis_kelamin: jenisKelamin,
  tanggal_lahir: tanggal,
  tempat_lahir: tempat,
  nama_ayah: ayah,
  nama_ibu: ibu,
  konfirmasi_persyaratan: true,
})
const dataSKCK = (keperluan: string, instansi: string) => ({
  keperluan,
  instansi_tujuan: instansi,
  konfirmasi_persyaratan: true,
})

async function main() {
  const authIds = await ensureDemoUsers()
  const idFor = (email: string) => {
    const id = authIds.get(email.toLowerCase())
    if (!id) throw new Error(`ID akun ${email} tidak ditemukan`)
    return id
  }
  const { rwByKode, rtByKode } = await fetchMaster()

  await clearDomainTables()

  let nikCounter = 0
  let phoneCounter = 0
  const nextNik = () => `320101${String((nikCounter += 1)).padStart(10, '0')}`
  const nextPhone = () => `08120000${String((phoneCounter += 1)).padStart(4, '0')}`

  const profileRows: Record<string, unknown>[] = []
  DEMO_USERS.forEach((demo, index) => {
    profileRows.push({
      id: idFor(demo.email),
      nama_lengkap: demo.nama,
      nik: nextNik(),
      alamat:
        demo.role === 'warga'
          ? alamatWarga(demo.rtKode ?? '', demo.rwKode ?? '', index + 1)
          : alamatAdmin(demo.role, demo.rtKode, demo.rwKode),
      rt_id: demo.rtKode ? rtByKode.get(demo.rtKode) : null,
      rw_id: demo.rwKode ? rwByKode.get(demo.rwKode) : null,
      role: demo.role,
      no_hp: nextPhone(),
      created_at: ts(600),
    })
  })

  const extraIds = new Map<string, string>()
  EXTRA_WARGA.forEach((extra, index) => {
    const id = randomUUID()
    extraIds.set(extra.key, id)
    profileRows.push({
      id,
      nama_lengkap: extra.nama,
      nik: nextNik(),
      alamat: alamatWarga(extra.rtKode, extra.rwKode, index + 8),
      rt_id: rtByKode.get(extra.rtKode),
      rw_id: rwByKode.get(extra.rwKode),
      role: 'warga' satisfies Role,
      no_hp: nextPhone(),
      created_at: ts(600),
    })
  })

  const warga: Record<string, WargaSeed> = {
    budi: { id: idFor('warga1@ladesa.demo'), nama_lengkap: 'Budi Santoso', rtKode: 'RT 001', rwKode: 'RW 01' },
    siti: { id: idFor('warga2@ladesa.demo'), nama_lengkap: 'Siti Aminah', rtKode: 'RT 003', rwKode: 'RW 02' },
  }
  for (const extra of EXTRA_WARGA) {
    warga[extra.key] = {
      id: extraIds.get(extra.key)!,
      nama_lengkap: extra.nama,
      rtKode: extra.rtKode,
      rwKode: extra.rwKode,
    }
  }

  const adminRtByKode: Record<string, { id: string | null; nama: string }> = {
    'RT 001': { id: idFor('admin.rt001@ladesa.demo'), nama: 'Andi Pratama' },
    'RT 002': { id: null, nama: 'Admin RT 002' },
    'RT 003': { id: idFor('admin.rt003@ladesa.demo'), nama: 'Dewi Lestari' },
    'RT 004': { id: null, nama: 'Admin RT 004' },
  }
  const adminRwByKode: Record<string, { id: string; nama: string }> = {
    'RW 01': { id: idFor('admin.rw01@ladesa.demo'), nama: 'Rina Wulandari' },
    'RW 02': { id: idFor('admin.rw02@ladesa.demo'), nama: 'Agus Salim' },
  }
  const adminPusat = { id: idFor('admin.pusat@ladesa.demo'), nama: 'Suryadi' }

  const audits: AuditRow[] = []
  const auditWarga = (
    actor: WargaSeed,
    jenis: JenisLayanan,
    pengajuanId: string,
    aksi: string,
    h: number,
    catatan: string | null = null,
  ): AuditRow => ({
    jenis_layanan: jenis,
    pengajuan_id: pengajuanId,
    actor_id: actor.id,
    actor_peran: 'warga',
    actor_nama: actor.nama_lengkap,
    aksi,
    tahap: null,
    catatan,
    created_at: ts(h),
  })
  const auditAdmin = (
    actor: WargaSeed,
    jenis: JenisLayanan,
    pengajuanId: string,
    tahap: Tahap,
    aksi: string,
    h: number,
    catatan: string | null = null,
  ): AuditRow => {
    const admin =
      tahap === 'rt'
        ? adminRtByKode[actor.rtKode]
        : tahap === 'rw'
          ? adminRwByKode[actor.rwKode]
          : adminPusat
    return {
      jenis_layanan: jenis,
      pengajuan_id: pengajuanId,
      actor_id: admin.id,
      actor_peran: tahap === 'rt' ? 'admin_rt' : tahap === 'rw' ? 'admin_rw' : 'admin_pusat',
      actor_nama: admin.nama,
      aksi,
      tahap,
      catatan,
      created_at: ts(h),
    }
  }
  const buildAudits = (
    actor: WargaSeed,
    jenis: JenisLayanan,
    pengajuanId: string,
    events: EventSeed[],
  ) => {
    const rows: AuditRow[] = []
    for (const event of events) {
      rows.push(
        event.oleh === 'warga'
          ? auditWarga(actor, jenis, pengajuanId, event.aksi, event.h, event.catatan ?? null)
          : auditAdmin(actor, jenis, pengajuanId, event.oleh, event.aksi, event.h, event.catatan ?? null),
      )
    }
    audits.push(...rows)
  }

  type SuratSeed = {
    warga: WargaSeed
    jenis: 'SKD' | 'SKTM' | 'SKU' | 'SPN' | 'SKL' | 'SKCK'
    status: string
    returnStage?: Tahap | null
    submittedH: number
    stageH: number
    data: Record<string, unknown>
    nomorSurat?: string
    kodeVerifikasi?: string
    tanggalTerbit?: string
    events: EventSeed[]
  }

  const suratSeeds: SuratSeed[] = [
    {
      warga: warga.budi,
      jenis: 'SKD',
      status: 'disetujui',
      submittedH: 120,
      stageH: 100,
      data: dataSKD('Pengurusan administrasi kependudukan', 'Jl. Melati No. 1, RT 001 / RW 01, Desa Sumbermakmur', 12),
      nomorSurat: `DS-SM/SKD/${WIB_YEAR}/0001`,
      kodeVerifikasi: 'VRF-7K2M-9QXR',
      tanggalTerbit: wibDate(0),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 120 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 110, catatan: 'Data pemohon sesuai dengan KTP dan KK.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 100, catatan: 'Terverifikasi untuk diteruskan ke Admin Pusat.' },
        { oleh: 'pusat', aksi: 'surat_terbit', h: 90 },
      ],
    },
    {
      warga: warga.budi,
      jenis: 'SKTM',
      status: 'menunggu_rt',
      submittedH: 2,
      stageH: 2,
      data: dataSKTM('Pengajuan keringanan biaya sekolah', 1500000, 3, 'Buruh harian'),
      events: [{ oleh: 'warga', aksi: 'diajukan', h: 2 }],
    },
    {
      warga: warga.budi,
      jenis: 'SKCK',
      status: 'revisi',
      returnStage: 'rw',
      submittedH: 40,
      stageH: 26,
      data: dataSKCK('Pengurusan surat keterangan catatan kepolisian', 'Kepolisian Resor Cendana'),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 40 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 30, catatan: 'Data dasar sudah sesuai.' },
        { oleh: 'rw', aksi: 'minta_revisi', h: 26, catatan: 'Mohon lengkapi keperluan dan nama instansi tujuan.' },
      ],
    },
    {
      warga: warga.ahmad,
      jenis: 'SKU',
      status: 'menunggu_rw',
      submittedH: 30,
      stageH: 20,
      data: dataSKU('Warung Kelontong Berkah', 'Perdagangan sembako', 'Jl. Kenanga No. 8, RT 001 / RW 01', 4, 2),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 30 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 20, catatan: 'Usaha terverifikasi berada di wilayah RT 001.' },
      ],
    },
    {
      warga: warga.ahmad,
      jenis: 'SPN',
      status: 'menunggu_rt',
      submittedH: 27,
      stageH: 27,
      data: dataSPN('Nur Aisyah', '3201020000000017', 'Jl. Kenanga No. 9, RT 002 / RW 01', wibDate(30), 'Kantor Urusan Agama Sukamaju'),
      events: [{ oleh: 'warga', aksi: 'diajukan', h: 27 }],
    },
    {
      warga: warga.nurlaila,
      jenis: 'SKL',
      status: 'ditolak',
      submittedH: 50,
      stageH: 50,
      data: dataSKL('Rafi Pratama', 'Laki-laki', wibDate(-10), 'Desa Sumbermakmur', 'Slamet Riyadi', 'Nurlaila'),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 50 },
        { oleh: 'rt', aksi: 'ditolak', h: 47, catatan: 'Nama anak belum sesuai dengan data pada Kartu Keluarga.' },
      ],
    },
    {
      warga: warga.siti,
      jenis: 'SKD',
      status: 'menunggu_pusat',
      submittedH: 70,
      stageH: 40,
      data: dataSKD('Pendaftaran administrasi kependudukan', 'Jl. Melati No. 2, RT 003 / RW 02, Desa Sumbermakmur', 8),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 70 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 60, catatan: 'Data sesuai dengan KK.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 40, catatan: 'Lengkap dan layak diteruskan.' },
      ],
    },
    {
      warga: warga.siti,
      jenis: 'SKTM',
      status: 'disetujui',
      submittedH: 90,
      stageH: 70,
      data: dataSKTM('Persyaratan bantuan pendidikan anak', 1200000, 4, 'Penjahit rumahan'),
      nomorSurat: `DS-SM/SKTM/${WIB_YEAR}/0001`,
      kodeVerifikasi: 'VRF-4N8P-3XYZ',
      tanggalTerbit: wibDate(0),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 90 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 80, catatan: 'Penghasilan sudah dicek di lapangan.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 70, catatan: 'Data memenuhi syarat.' },
        { oleh: 'pusat', aksi: 'surat_terbit', h: 60 },
      ],
    },
    {
      warga: warga.rudi,
      jenis: 'SKCK',
      status: 'dibatalkan',
      submittedH: 15,
      stageH: 15,
      data: dataSKCK('Persyaratan pekerjaan baru', 'Perusahaan di Kabupaten Cendana'),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 15 },
        { oleh: 'warga', aksi: 'dibatalkan', h: 12, catatan: 'Pemohon membatalkan karena dokumen sudah diurus langsung.' },
      ],
    },
    {
      warga: warga.joko,
      jenis: 'SKU',
      status: 'menunggu_pusat',
      submittedH: 72,
      stageH: 55,
      data: dataSKU('Bengkel Motor Joko', 'Reparasi kendaraan', 'Jl. Mawar No. 5, RT 002 / RW 01', 6, 3),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 72 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 60, catatan: 'Usaha beroperasi di RT 002.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 55, catatan: 'Diteruskan ke Admin Pusat.' },
      ],
    },
    {
      warga: warga.marlina,
      jenis: 'SKL',
      status: 'menunggu_rw',
      submittedH: 20,
      stageH: 10,
      data: dataSKL('Aisyah Putri', 'Perempuan', wibDate(-3), 'Desa Sumbermakmur', 'Hendra Gunawan', 'Marlina'),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 20 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 10, catatan: 'Kelahiran sudah dicatat.' },
      ],
    },
    {
      warga: warga.taufik,
      jenis: 'SPN',
      status: 'menunggu_pusat',
      submittedH: 68,
      stageH: 38,
      data: dataSPN('Dewi Safitri', '3201040000000021', 'Jl. Anggrek No. 7, RT 004 / RW 02', wibDate(21), 'Kantor Urusan Agama Sukamaju'),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 68 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 58, catatan: 'Data calon pasangan sudah diperiksa.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 38, catatan: 'Diteruskan ke Admin Pusat.' },
      ],
    },
    {
      warga: warga.wati,
      jenis: 'SKCK',
      status: 'ditolak',
      submittedH: 60,
      stageH: 50,
      data: dataSKCK('Persyaratan pelatihan kerja', 'Balai Latihan Kerja Sukamaju'),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 60 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 50, catatan: 'Berkas sudah diterima RT.' },
        { oleh: 'rw', aksi: 'ditolak', h: 46, catatan: 'Persyaratan kepolisian belum dilengkapi oleh pemohon.' },
      ],
    },
    {
      warga: warga.slamet,
      jenis: 'SKTM',
      status: 'revisi',
      returnStage: 'rt',
      submittedH: 30,
      stageH: 24,
      data: dataSKTM('Pengajuan bantuan sembako', 900000, 2, 'Petani'),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 30 },
        { oleh: 'rt', aksi: 'minta_revisi', h: 24, catatan: 'Mohon perjelas rincian penghasilan bulanan.' },
      ],
    },
  ]

  const suratRows = suratSeeds.map((seed, index) => {
    const id = randomUUID()
    buildAudits(seed.warga, 'surat', id, seed.events)
    const latestH = Math.min(seed.submittedH, seed.stageH, ...seed.events.map((event) => event.h))
    return {
      id,
      kode_resi: kodeResi('SRT', index + 1),
      warga_id: seed.warga.id,
      jenis_surat_kode: seed.jenis,
      status: seed.status,
      return_stage: seed.returnStage ?? null,
      data: seed.data,
      stage_entered_at: ts(seed.stageH),
      submitted_at: ts(seed.submittedH),
      nomor_surat: seed.nomorSurat ?? null,
      kode_verifikasi: seed.kodeVerifikasi ?? null,
      tanggal_terbit: seed.tanggalTerbit ?? null,
      created_at: ts(seed.submittedH),
      updated_at: ts(latestH),
    }
  })

  type PengaduanSeed = {
    warga: WargaSeed
    kategori: string
    judul: string
    deskripsi: string
    patokanLokasi?: string | null
    fotoPath?: string | null
    status: string
    returnStage?: Tahap | null
    submittedH: number
    stageH: number
    events: EventSeed[]
  }

  const pengaduanSeeds: PengaduanSeed[] = [
    {
      warga: warga.budi,
      kategori: 'Infrastruktur',
      judul: 'Jalan berlubang di depan balai warga',
      deskripsi: 'Lubang cukup besar di depan balai warga RT 001 dan berbahaya bagi pengendara sepeda motor saat malam.',
      patokanLokasi: 'Gang Melati, RT 001 / RW 01',
      fotoPath: `${warga.budi.id}/seed-pengaduan-jalan.jpg`,
      status: 'menunggu_rt',
      submittedH: 4,
      stageH: 4,
      events: [{ oleh: 'warga', aksi: 'diajukan', h: 4 }],
    },
    {
      warga: warga.budi,
      kategori: 'Infrastruktur',
      judul: 'Lampu jalan gang mawar mati',
      deskripsi: 'Sudah tiga malam lampu jalan di gang mawar tidak menyala sehingga jalan sangat gelap bagi warga.',
      patokanLokasi: 'Gang Mawar, RT 001 / RW 01',
      fotoPath: null,
      status: 'selesai',
      submittedH: 120,
      stageH: 100,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 120 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 110, catatan: 'Titik lampu sudah dicek bersama petugas.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 100, catatan: 'Diteruskan ke petugas teknis desa.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 90, catatan: 'Lampu jalan sudah diperbaiki oleh petugas desa.' },
      ],
    },
    {
      warga: warga.ahmad,
      kategori: 'Kebersihan & Lingkungan',
      judul: 'Sampah menumpuk di saluran air',
      deskripsi: 'Saluran air di depan rumah warga tersumbat sampah sehingga air tidak mengalir dan mulai berbau.',
      patokanLokasi: 'Saluran air RT 001, dekat pos ronda',
      fotoPath: null,
      status: 'menunggu_rw',
      submittedH: 30,
      stageH: 20,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 30 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 20, catatan: 'Sudah diverifikasi di lokasi.' },
      ],
    },
    {
      warga: warga.siti,
      kategori: 'Pelayanan Publik',
      judul: 'Loket administrasi buka terlambat',
      deskripsi: 'Petugas loket administrasi desa sering baru membuka pelayanan satu jam setelah jadwal yang diumumkan.',
      patokanLokasi: 'Kantor Desa Sumbermakmur',
      fotoPath: null,
      status: 'menunggu_rt',
      submittedH: 30,
      stageH: 30,
      events: [{ oleh: 'warga', aksi: 'diajukan', h: 30 }],
    },
    {
      warga: warga.rudi,
      kategori: 'Keamanan & Ketertiban',
      judul: 'Pos ronda tidak dikunci saat malam',
      deskripsi: 'Pintu pos ronda di RT 003 sering dibiarkan terbuka pada malam hari sehingga peralatan mudah hilang.',
      patokanLokasi: 'Pos ronda RT 003 / RW 02',
      fotoPath: `${warga.rudi.id}/seed-pengaduan-pos.png`,
      status: 'revisi',
      returnStage: 'rt',
      submittedH: 25,
      stageH: 20,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 25 },
        { oleh: 'rt', aksi: 'minta_revisi', h: 20, catatan: 'Mohon tambahkan patokan lokasi yang lebih jelas.' },
      ],
    },
    {
      warga: warga.joko,
      kategori: 'Sosial & Kesejahteraan',
      judul: 'Warga lansia membutuhkan bantuan makan',
      deskripsi: 'Seorang warga lansia di RT 002 hidup sendiri dan membutuhkan bantuan makanan setiap hari.',
      patokanLokasi: 'Jl. Mawar No. 3, RT 002 / RW 01',
      fotoPath: null,
      status: 'menunggu_pusat',
      submittedH: 80,
      stageH: 50,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 80 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 70, catatan: 'Sudah dikunjungi bersama pengurus RW.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 50, catatan: 'Diusulkan untuk bantuan sosial desa.' },
      ],
    },
    {
      warga: warga.marlina,
      kategori: 'Kebersihan & Lingkungan',
      judul: 'Bau tidak sedap dari TPS sementara',
      deskripsi: 'Tempat pembuangan sampah sementara menimbulkan bau tidak sedap setiap sore menjelang malam.',
      patokanLokasi: 'TPS sementara RT 004 / RW 02',
      fotoPath: null,
      status: 'ditolak',
      submittedH: 45,
      stageH: 45,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 45 },
        { oleh: 'rt', aksi: 'ditolak', h: 42, catatan: 'Laporan sudah ditangani melalui kegiatan kebersihan rutin.' },
      ],
    },
    {
      warga: warga.nurlaila,
      kategori: 'Pelayanan Publik',
      judul: 'Surat undangan tidak terkirim ke warga',
      deskripsi: 'Undangan rapat warga dari RT 001 tidak sampai ke beberapa rumah karena tidak diantar petugas.',
      patokanLokasi: 'Wilayah RT 001 / RW 01',
      fotoPath: null,
      status: 'menunggu_rw',
      submittedH: 12,
      stageH: 5,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 12 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 5, catatan: 'Akan dirapikan jadwal pengantaran undangan.' },
      ],
    },
    {
      warga: warga.taufik,
      kategori: 'Lainnya',
      judul: 'Kebisingan kegiatan malam di lapangan',
      deskripsi: 'Kegiatan saat malam di lapangan desa menimbulkan kebisingan hingga larut malam bagi warga sekitar.',
      patokanLokasi: 'Lapangan Desa Sumbermakmur',
      fotoPath: null,
      status: 'dibatalkan',
      submittedH: 10,
      stageH: 10,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 10 },
        { oleh: 'warga', aksi: 'dibatalkan', h: 8, catatan: 'Pemohon telah berdamai dengan penyelenggara kegiatan.' },
      ],
    },
  ]

  const pengaduanRows = pengaduanSeeds.map((seed, index) => {
    const id = randomUUID()
    buildAudits(seed.warga, 'pengaduan', id, seed.events)
    const latestH = Math.min(seed.submittedH, seed.stageH, ...seed.events.map((event) => event.h))
    return {
      id,
      kode_resi: kodeResi('ADU', index + 1),
      warga_id: seed.warga.id,
      kategori: seed.kategori,
      judul: seed.judul,
      deskripsi: seed.deskripsi,
      patokan_lokasi: seed.patokanLokasi ?? null,
      foto_path: seed.fotoPath ?? null,
      status: seed.status,
      return_stage: seed.returnStage ?? null,
      stage_entered_at: ts(seed.stageH),
      submitted_at: ts(seed.submittedH),
      created_at: ts(seed.submittedH),
      updated_at: ts(latestH),
    }
  })

  const programAId = randomUUID()
  const programBId = randomUUID()
  const programRows = [
    {
      id: programAId,
      nama: 'Bantuan Sembako Keluarga Prasejahtera',
      kategori: 'Sembako',
      deskripsi: 'Paket sembako bulanan untuk keluarga prasejahtera di Desa Sumbermakmur.',
      syarat: ['KTP & KK', 'Surat Keterangan Tidak Mampu'],
      kuota: 5,
      periode_mulai: wibDate(-30),
      periode_selesai: wibDate(30),
      dibuka: true,
      created_by: adminPusat.id,
      created_at: ts(400),
      updated_at: ts(400),
    },
    {
      id: programBId,
      nama: 'Beasiswa Anak Sekolah Tahun Ajaran Baru',
      kategori: 'Pendidikan',
      deskripsi: 'Bantuan biaya pendidikan untuk anak sekolah tingkat dasar dan menengah.',
      syarat: ['Kartu pelajar', 'Kartu keluarga'],
      kuota: 4,
      periode_mulai: wibDate(-90),
      periode_selesai: wibDate(-10),
      dibuka: false,
      created_by: adminPusat.id,
      created_at: ts(400),
      updated_at: ts(100),
    },
  ]

  type BansosSeed = {
    warga: WargaSeed
    programId: string
    status: string
    returnStage?: Tahap | null
    submittedH: number
    stageH: number
    alasan: string
    penghasilan: number
    tanggungan: number
    kondisiKhusus?: string | null
    tanggalPenyaluran?: string | null
    catatanPenyaluran?: string | null
    events: EventSeed[]
  }

  const bansosSeeds: BansosSeed[] = [
    {
      warga: warga.budi,
      programId: programAId,
      status: 'tersalurkan',
      submittedH: 140,
      stageH: 112,
      alasan: 'Kepala keluarga dengan penghasilan harian tidak tetap dan tiga tanggungan anak.',
      penghasilan: 1400000,
      tanggungan: 3,
      kondisiKhusus: 'Memiliki anak usia sekolah',
      tanggalPenyaluran: wibDate(-4),
      catatanPenyaluran: 'Sembako diserahkan di balai RW 01 dan diterima langsung oleh pemohon.',
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 140 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 130, catatan: 'Kondisi keluarga sudah diverifikasi.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 120, catatan: 'Data penghasilan sesuai.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 112, catatan: 'Disetujui untuk penyaluran.' },
        { oleh: 'pusat', aksi: 'penyaluran_dicatat', h: 96, catatan: 'Penyaluran paket sembako dicatat.' },
      ],
    },
    {
      warga: warga.ahmad,
      programId: programAId,
      status: 'disetujui',
      submittedH: 120,
      stageH: 100,
      alasan: 'Penghasilan sebagai pedagang kecil tidak mencukupi kebutuhan pangan keluarga.',
      penghasilan: 1600000,
      tanggungan: 4,
      kondisiKhusus: null,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 120 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 110, catatan: 'Usaha dan penghasilan sudah dicek.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 100, catatan: 'Layak dibantu.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 90, catatan: 'Menunggu penyaluran.' },
      ],
    },
    {
      warga: warga.siti,
      programId: programAId,
      status: 'disetujui',
      submittedH: 110,
      stageH: 90,
      alasan: 'Penjahit rumahan dengan penghasilan bulanan rendah dan empat tanggungan keluarga.',
      penghasilan: 1200000,
      tanggungan: 4,
      kondisiKhusus: 'Kepala keluarga perempuan',
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 110 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 100, catatan: 'Sudah dikonfirmasi ke tetangga.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 90, catatan: 'Layak dibantu.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 80, catatan: 'Disetujui.' },
      ],
    },
    {
      warga: warga.marlina,
      programId: programAId,
      status: 'tersalurkan',
      submittedH: 130,
      stageH: 100,
      alasan: 'Suami bekerja serabutan dan penghasilan tidak tetap untuk lima anggota keluarga.',
      penghasilan: 1300000,
      tanggungan: 5,
      kondisiKhusus: 'Anggota keluarga lansia',
      tanggalPenyaluran: wibDate(-2),
      catatanPenyaluran: 'Paket sembako diambil di kantor desa oleh pemohon.',
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 130 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 120, catatan: 'Data keluarga sesuai.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 110, catatan: 'Diteruskan ke Pusat.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 100, catatan: 'Disetujui.' },
        { oleh: 'pusat', aksi: 'penyaluran_dicatat', h: 48, catatan: 'Penyaluran paket sembako dicatat.' },
      ],
    },
    {
      warga: warga.joko,
      programId: programAId,
      status: 'menunggu_pusat',
      submittedH: 80,
      stageH: 50,
      alasan: 'Penghasilan bengkel tidak stabil dan harus menanggung biaya sekolah tiga anak.',
      penghasilan: 1700000,
      tanggungan: 3,
      kondisiKhusus: null,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 80 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 70, catatan: 'Kondisi bengkel sudah dicek.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 50, catatan: 'Diteruskan ke Admin Pusat.' },
      ],
    },
    {
      warga: warga.nurlaila,
      programId: programAId,
      status: 'menunggu_rw',
      submittedH: 30,
      stageH: 20,
      alasan: 'Penghasilan dari menjahit tidak mencukupi kebutuhan makan keluarga setiap bulan.',
      penghasilan: 1000000,
      tanggungan: 2,
      kondisiKhusus: 'Memiliki anggota keluarga sakit kronis',
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 30 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 20, catatan: 'Sudah diverifikasi di RT.' },
      ],
    },
    {
      warga: warga.rudi,
      programId: programAId,
      status: 'revisi',
      returnStage: 'rt',
      submittedH: 26,
      stageH: 22,
      alasan: 'Penghasilan buruh kebun tidak tetap dan keluarga membutuhkan bantuan pangan.',
      penghasilan: 1350000,
      tanggungan: 2,
      kondisiKhusus: null,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 26 },
        { oleh: 'rt', aksi: 'minta_revisi', h: 22, catatan: 'Mohon lampirkan rincian penghasilan bulanan.' },
      ],
    },
    {
      warga: warga.wati,
      programId: programAId,
      status: 'menunggu_rt',
      submittedH: 30,
      stageH: 30,
      alasan: 'Penjual makanan ringan dengan penghasilan tidak tetap dan dua tanggungan anak.',
      penghasilan: 1100000,
      tanggungan: 2,
      kondisiKhusus: null,
      events: [{ oleh: 'warga', aksi: 'diajukan', h: 30 }],
    },
    {
      warga: warga.slamet,
      programId: programBId,
      status: 'ditolak',
      submittedH: 360,
      stageH: 360,
      alasan: 'Petani kecil dengan penghasilan panen tidak menentu dan anak sedang sekolah dasar.',
      penghasilan: 1500000,
      tanggungan: 3,
      kondisiKhusus: 'Anak penerima beasiswa sekolah dasar',
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 360 },
        { oleh: 'rt', aksi: 'ditolak', h: 356, catatan: 'Program beasiswa sudah ditutup sehingga pendaftaran tidak dapat diproses.' },
      ],
    },
    {
      warga: warga.taufik,
      programId: programBId,
      status: 'dibatalkan',
      submittedH: 300,
      stageH: 300,
      alasan: 'Keluarga membutuhkan bantuan biaya sekolah untuk anak tingkat menengah pertama.',
      penghasilan: 1800000,
      tanggungan: 2,
      kondisiKhusus: null,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 300 },
        { oleh: 'warga', aksi: 'dibatalkan', h: 296, catatan: 'Pemohon membatalkan pendaftaran karena mendapat bantuan lain.' },
      ],
    },
  ]

  const bansosRows = bansosSeeds.map((seed, index) => {
    const id = randomUUID()
    buildAudits(seed.warga, 'bansos', id, seed.events)
    const latestH = Math.min(seed.submittedH, seed.stageH, ...seed.events.map((event) => event.h))
    return {
      id,
      kode_resi: kodeResi('BNS', index + 1),
      program_id: seed.programId,
      warga_id: seed.warga.id,
      alasan: seed.alasan,
      penghasilan: seed.penghasilan,
      tanggungan: seed.tanggungan,
      kondisi_khusus: seed.kondisiKhusus ?? null,
      status: seed.status,
      return_stage: seed.returnStage ?? null,
      stage_entered_at: ts(seed.stageH),
      submitted_at: ts(seed.submittedH),
      tanggal_penyaluran: seed.tanggalPenyaluran ?? null,
      catatan_penyaluran: seed.catatanPenyaluran ?? null,
      created_at: ts(seed.submittedH),
      updated_at: ts(latestH),
    }
  })

  const asetIds = {
    tenda: randomUUID(),
    kursi: randomUUID(),
    sound: randomUUID(),
    proyektor: randomUUID(),
    kompor: randomUUID(),
    bola: randomUUID(),
    meja: randomUUID(),
  }
  const asetRows = [
    {
      id: asetIds.tenda,
      nama: 'Tenda Sarnavil 4x6',
      kategori: 'Tenda & Perlengkapan Acara',
      deskripsi: 'Tenda terpal ukuran 4x6 meter untuk kegiatan warga.',
      stok_total: 4,
      kondisi: 'Baik',
      aktif: true,
      created_at: ts(500),
      updated_at: ts(500),
    },
    {
      id: asetIds.kursi,
      nama: 'Kursi Lipat',
      kategori: 'Furnitur',
      deskripsi: 'Kursi lipat plastik untuk rapat dan acara desa.',
      stok_total: 40,
      kondisi: 'Baik',
      aktif: true,
      created_at: ts(500),
      updated_at: ts(500),
    },
    {
      id: asetIds.sound,
      nama: 'Sound System Portable',
      kategori: 'Elektronik & Sound System',
      deskripsi: 'Paket speaker aktif dan mixer untuk kegiatan lapangan.',
      stok_total: 2,
      kondisi: 'Baik',
      aktif: true,
      created_at: ts(500),
      updated_at: ts(500),
    },
    {
      id: asetIds.proyektor,
      nama: 'Proyektor',
      kategori: 'Elektronik & Sound System',
      deskripsi: 'Proyektor untuk presentasi dan kegiatan belajar warga.',
      stok_total: 1,
      kondisi: 'Rusak ringan',
      aktif: true,
      created_at: ts(500),
      updated_at: ts(500),
    },
    {
      id: asetIds.kompor,
      nama: 'Kompor & Dandang Lapangan',
      kategori: 'Alat Masak',
      deskripsi: 'Peralatan memasak untuk kegiatan gotong royong warga.',
      stok_total: 0,
      kondisi: 'Rusak ringan',
      aktif: true,
      created_at: ts(500),
      updated_at: ts(500),
    },
    {
      id: asetIds.bola,
      nama: 'Bola Voli & Net',
      kategori: 'Alat Olahraga',
      deskripsi: 'Perlengkapan lapangan voli untuk kegiatan olahraga warga.',
      stok_total: 6,
      kondisi: 'Baik',
      aktif: true,
      created_at: ts(500),
      updated_at: ts(500),
    },
    {
      id: asetIds.meja,
      nama: 'Meja Panjang',
      kategori: 'Furnitur',
      deskripsi: 'Meja panjang kayu untuk acara dan rapat desa.',
      stok_total: 10,
      kondisi: 'Rusak berat',
      aktif: false,
      created_at: ts(500),
      updated_at: ts(500),
    },
  ]

  type PeminjamanSeed = {
    warga: WargaSeed
    asetId: string
    jumlah: number
    tanggalMulai: string
    tanggalSelesai: string
    keperluan: string
    status: string
    returnStage?: Tahap | null
    submittedH: number
    stageH: number
    tanggalAmbil?: string | null
    tanggalKembali?: string | null
    catatanKembali?: string | null
    events: EventSeed[]
  }

  const peminjamanSeeds: PeminjamanSeed[] = [
    {
      warga: warga.budi,
      asetId: asetIds.tenda,
      jumlah: 2,
      tanggalMulai: wibDate(3),
      tanggalSelesai: wibDate(5),
      keperluan: 'Peminjaman tenda untuk acara hajatan keluarga di RT 001.',
      status: 'disetujui',
      submittedH: 100,
      stageH: 80,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 100 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 90, catatan: 'Keperluan warga RT 001.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 80, catatan: 'Stok tenda mencukupi.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 70, catatan: 'Disetujui untuk tanggal yang diminta.' },
      ],
    },
    {
      warga: warga.siti,
      asetId: asetIds.tenda,
      jumlah: 2,
      tanggalMulai: wibDate(4),
      tanggalSelesai: wibDate(6),
      keperluan: 'Peminjaman tenda untuk kegiatan pengajian warga RW 02.',
      status: 'disetujui',
      submittedH: 90,
      stageH: 70,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 90 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 80, catatan: 'Kegiatan warga RT 003.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 70, catatan: 'Stok tenda mencukupi.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 60, catatan: 'Disetujui untuk tanggal yang diminta.' },
      ],
    },
    {
      warga: warga.ahmad,
      asetId: asetIds.kursi,
      jumlah: 20,
      tanggalMulai: wibDate(-5),
      tanggalSelesai: wibDate(-1),
      keperluan: 'Peminjaman kursi untuk rapat karang taruna RT 001 di balai warga.',
      status: 'dipinjam',
      submittedH: 180,
      stageH: 160,
      tanggalAmbil: wibDate(-5),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 180 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 170, catatan: 'Keperluan rapat warga.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 160, catatan: 'Stok kursi cukup.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 150, catatan: 'Disetujui.' },
        { oleh: 'pusat', aksi: 'ditandai_dipinjam', h: 120, catatan: 'Kursi sudah diambil pemohon.' },
      ],
    },
    {
      warga: warga.joko,
      asetId: asetIds.kursi,
      jumlah: 10,
      tanggalMulai: wibDate(-10),
      tanggalSelesai: wibDate(-7),
      keperluan: 'Peminjaman kursi untuk kegiatan pelatihan usaha warga RT 002.',
      status: 'dikembalikan',
      submittedH: 300,
      stageH: 280,
      tanggalAmbil: wibDate(-10),
      tanggalKembali: wibDate(-7),
      catatanKembali: 'Semua kursi kembali lengkap dengan kondisi baik.',
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 300 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 290, catatan: 'Kegiatan warga RT 002.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 280, catatan: 'Stok kursi cukup.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 270, catatan: 'Disetujui.' },
        { oleh: 'pusat', aksi: 'ditandai_dipinjam', h: 240, catatan: 'Kursi diambil untuk pelatihan.' },
        { oleh: 'pusat', aksi: 'dikembalikan', h: 168, catatan: 'Kursi dikembalikan lengkap dan baik.' },
      ],
    },
    {
      warga: warga.marlina,
      asetId: asetIds.sound,
      jumlah: 1,
      tanggalMulai: wibDate(-2),
      tanggalSelesai: wibDate(1),
      keperluan: 'Peminjaman sound system untuk kegiatan senam warga RW 02.',
      status: 'dipinjam',
      submittedH: 120,
      stageH: 100,
      tanggalAmbil: wibDate(-2),
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 120 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 110, catatan: 'Kegiatan warga RT 004.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 100, catatan: 'Stok sound system cukup.' },
        { oleh: 'pusat', aksi: 'disetujui_pusat', h: 96, catatan: 'Disetujui.' },
        { oleh: 'pusat', aksi: 'ditandai_dipinjam', h: 48, catatan: 'Sound system sudah diambil pemohon.' },
      ],
    },
    {
      warga: warga.rudi,
      asetId: asetIds.sound,
      jumlah: 1,
      tanggalMulai: wibDate(1),
      tanggalSelesai: wibDate(3),
      keperluan: 'Peminjaman sound system untuk lomba kebersihan lingkungan RT 003.',
      status: 'menunggu_pusat',
      submittedH: 70,
      stageH: 38,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 70 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 60, catatan: 'Kegiatan warga RT 003.' },
        { oleh: 'rw', aksi: 'disetujui_rw', h: 38, catatan: 'Diteruskan ke Admin Pusat.' },
      ],
    },
    {
      warga: warga.wati,
      asetId: asetIds.proyektor,
      jumlah: 1,
      tanggalMulai: wibDate(5),
      tanggalSelesai: wibDate(7),
      keperluan: 'Peminjaman proyektor untuk kegiatan belajar kelompok anak di RT 002.',
      status: 'menunggu_rw',
      submittedH: 30,
      stageH: 20,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 30 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 20, catatan: 'Kegiatan belajar warga RT 002.' },
      ],
    },
    {
      warga: warga.taufik,
      asetId: asetIds.bola,
      jumlah: 2,
      tanggalMulai: wibDate(2),
      tanggalSelesai: wibDate(4),
      keperluan: 'Peminjaman bola voli dan net untuk turnamen antar-RT di lapangan desa.',
      status: 'revisi',
      returnStage: 'rw',
      submittedH: 33,
      stageH: 20,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 33 },
        { oleh: 'rt', aksi: 'disetujui_rt', h: 28, catatan: 'Kegiatan olahraga RT 004.' },
        { oleh: 'rw', aksi: 'minta_revisi', h: 20, catatan: 'Mohon perjelas keperluan dan jumlah pemain yang akan memakai perlengkapan.' },
      ],
    },
    {
      warga: warga.nurlaila,
      asetId: asetIds.kursi,
      jumlah: 5,
      tanggalMulai: wibDate(1),
      tanggalSelesai: wibDate(2),
      keperluan: 'Peminjaman kursi untuk pertemuan kader posyandu di RT 001.',
      status: 'menunggu_rt',
      submittedH: 27,
      stageH: 27,
      events: [{ oleh: 'warga', aksi: 'diajukan', h: 27 }],
    },
    {
      warga: warga.hendra,
      asetId: asetIds.tenda,
      jumlah: 1,
      tanggalMulai: wibDate(7),
      tanggalSelesai: wibDate(9),
      keperluan: 'Peminjaman tenda untuk kegiatan pasar rakyat di lapangan desa.',
      status: 'ditolak',
      submittedH: 50,
      stageH: 50,
      events: [
        { oleh: 'warga', aksi: 'diajukan', h: 50 },
        { oleh: 'rt', aksi: 'ditolak', h: 47, catatan: 'Jadwal bentrok dengan agenda desa dan tenda sedang digunakan.' },
      ],
    },
  ]

  const peminjamanRows = peminjamanSeeds.map((seed, index) => {
    const id = randomUUID()
    buildAudits(seed.warga, 'aset', id, seed.events)
    const latestH = Math.min(seed.submittedH, seed.stageH, ...seed.events.map((event) => event.h))
    return {
      id,
      kode_resi: kodeResi('ASET', index + 1),
      aset_id: seed.asetId,
      warga_id: seed.warga.id,
      jumlah: seed.jumlah,
      tanggal_mulai: seed.tanggalMulai,
      tanggal_selesai: seed.tanggalSelesai,
      keperluan: seed.keperluan,
      status: seed.status,
      return_stage: seed.returnStage ?? null,
      stage_entered_at: ts(seed.stageH),
      submitted_at: ts(seed.submittedH),
      tanggal_ambil: seed.tanggalAmbil ?? null,
      tanggal_kembali: seed.tanggalKembali ?? null,
      catatan_kondisi_kembali: seed.catatanKembali ?? null,
      created_at: ts(seed.submittedH),
      updated_at: ts(latestH),
    }
  })

  const counterYear = Number(WIB_YEAR)
  const counterRows = [
    { jenis_surat_kode: 'SKD', tahun: counterYear, terakhir: 1 },
    { jenis_surat_kode: 'SKTM', tahun: counterYear, terakhir: 1 },
  ]

  await insertRows('profiles', profileRows)
  await insertRows('surat_pengajuan', suratRows)
  await insertRows('pengaduan', pengaduanRows)
  await insertRows('bansos_program', programRows)
  await insertRows('bansos_pendaftaran', bansosRows)
  await insertRows('aset', asetRows)
  await insertRows('peminjaman_aset', peminjamanRows)
  await insertRows(
    'audit_log',
    audits.map((row) => ({ ...row })),
  )
  await insertRows('nomor_surat_counter', counterRows)

  const tables = [
    'rw',
    'rt',
    'profiles',
    'jenis_surat',
    'surat_pengajuan',
    'pengaduan',
    'bansos_program',
    'bansos_pendaftaran',
    'aset',
    'peminjaman_aset',
    'audit_log',
    'nomor_surat_counter',
  ] as const
  const counts: Record<string, number> = {}
  for (const table of tables) {
    const { count, error } = await service.from(table).select('*', { count: 'exact', head: true })
    if (error) throw new Error(`Gagal menghitung ${table}: ${error.message}`)
    counts[table] = count ?? 0
  }

  console.log('Seed selesai.')
  console.log(`- rw=${counts.rw} rt=${counts.rt} profiles=${counts.profiles} jenis_surat=${counts.jenis_surat}`)
  console.log(`- surat_pengajuan=${counts.surat_pengajuan} pengaduan=${counts.pengaduan}`)
  console.log(`- bansos_program=${counts.bansos_program} bansos_pendaftaran=${counts.bansos_pendaftaran}`)
  console.log(`- aset=${counts.aset} peminjaman_aset=${counts.peminjaman_aset}`)
  console.log(`- audit_log=${counts.audit_log} nomor_surat_counter=${counts.nomor_surat_counter}`)
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : 'kegagalan tidak diketahui'
  console.error(`Seed gagal: ${message}`)
  process.exit(1)
})
