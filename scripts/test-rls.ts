import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

loadEnv({ path: resolve(process.cwd(), '.env.local') })

type Role = 'warga' | 'admin_rt' | 'admin_rw' | 'admin_pusat'
type ProfileLite = { id: string; rt_id: string | null; rw_id: string | null; role: Role; nama_lengkap: string }
type PengajuanRow = { id: string; warga_id: string; kode_resi: string; status: string; updated_at: string }
type AuditLite = { id: number; jenis_layanan: string; pengajuan_id: string; catatan: string | null }
type RowBase = { id: string; kode_resi: string; warga_id: string; status: string; stage_entered_at: string; submitted_at: string }
type SuratDb = RowBase & { nomor_surat: string | null; kode_verifikasi: string | null }
type PengaduanDb = RowBase & { kategori: string }
type AuditDb = {
  id: number
  jenis_layanan: string
  pengajuan_id: string
  aksi: string
  tahap: string | null
  actor_nama: string | null
  created_at: string
}
type FreshRows = { surat: SuratDb[]; pengaduan: PengaduanDb[]; bansos: RowBase[]; aset: RowBase[]; audits: AuditDb[] }
type UnifiedRow = RowBase & { jenis: string; success: boolean; ditolak: boolean; decision_at: number | null; kategori: string | null }
type RpcEnvelope<T = Record<string, unknown>> = { data: T | null; error: { message: string } | null }
type SbClient = SupabaseClient

const MODULE_CONFIG = {
  surat: { finalStatuses: ['disetujui'], successAction: 'surat_terbit' },
  pengaduan: { finalStatuses: ['selesai'], successAction: 'disetujui_pusat' },
  bansos: { finalStatuses: ['disetujui', 'tersalurkan'], successAction: 'disetujui_pusat' },
  aset: { finalStatuses: ['disetujui', 'dipinjam', 'dikembalikan'], successAction: 'disetujui_pusat' },
} as const

const rawSupabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const rawAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
const rawServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const rawDemoPassword = process.env.DEMO_PASSWORD || process.env.VITE_DEMO_PASSWORD

if (!rawSupabaseUrl || !rawAnonKey || !rawServiceRoleKey || !rawDemoPassword) {
  console.error(
    'Variabel lingkungan belum lengkap: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, DEMO_PASSWORD (lihat .env.local).',
  )
  process.exit(1)
}

const supabaseUrl: string = rawSupabaseUrl
const anonKey: string = rawAnonKey
const serviceRoleKey: string = rawServiceRoleKey
const demoPassword: string = rawDemoPassword

const service = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const TABLES_ALL = [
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
const TRANSAKSI_TABLES = ['surat_pengajuan', 'pengaduan', 'bansos_pendaftaran', 'peminjaman_aset'] as const
const MASTER_COLUMNS: Record<string, string> = {
  rw: 'id',
  rt: 'id',
  jenis_surat: 'kode',
  bansos_program: 'id',
  aset: 'id',
}
const JENIS_TO_TABLE: Record<string, (typeof TRANSAKSI_TABLES)[number]> = {
  surat: 'surat_pengajuan',
  pengaduan: 'pengaduan',
  bansos: 'bansos_pendaftaran',
  aset: 'peminjaman_aset',
}

const RESI_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const wibFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const wibDate = (offsetDays = 0) => {
  const parts = wibFormatter.formatToParts(new Date(Date.now() + offsetDays * 86_400_000))
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${pick('year')}-${pick('month')}-${pick('day')}`
}
const yyMM = `${wibDate(0).slice(2, 4)}${wibDate(0).slice(5, 7)}`
const randomSuffix = () =>
  Array.from({ length: 6 }, () => RESI_ALPHABET[Math.floor(Math.random() * RESI_ALPHABET.length)]).join('')
const makeResi = (prefix: string) => `LDS-${prefix}-${yyMM}-${randomSuffix()}`

const state = {
  pass: 0,
  fail: 0,
  fixturePengaduanId: null as string | null,
  fixturePath: null as string | null,
  attemptedResi: [] as { table: string; kodeResi: string }[],
  auditMarker: `uji-rls-${Date.now()}`,
  createdIds: { surat: [] as string[], pengaduan: [] as string[], bansos: [] as string[], aset: [] as string[] },
  createdProgramIds: [] as string[],
  createdAsetIds: [] as string[],
  counterSnapshot: null as { jenis_surat_kode: string; tahun: number; terakhir: number }[] | null,
}

function record(name: string, ok: boolean, detail = '') {
  if (ok) {
    state.pass += 1
    console.log(`PASS ${name}`)
  } else {
    state.fail += 1
    console.log(`FAIL ${name}${detail ? ` - ${detail}` : ''}`)
  }
}

function sameSet(actual: string[], expected: Set<string>) {
  if (actual.length !== expected.size) return false
  const seen = new Set(actual)
  if (seen.size !== actual.length) return false
  for (const id of seen) if (!expected.has(id)) return false
  return true
}

function wargaVisible(
  wargaId: string,
  me: ProfileLite,
  role: Role,
  profilesById: Map<string, ProfileLite>,
) {
  if (wargaId === me.id) return true
  if (role === 'admin_pusat') return true
  const warga = profilesById.get(wargaId)
  if (!warga) return false
  if (role === 'admin_rt') return me.rt_id !== null && warga.rt_id === me.rt_id
  if (role === 'admin_rw') return me.rw_id !== null && warga.rw_id === me.rw_id
  return false
}

function profileVisible(target: ProfileLite, me: ProfileLite, role: Role) {
  if (target.id === me.id) return true
  if (role === 'admin_pusat') return true
  if (role === 'admin_rt') {
    return target.role === 'warga' && me.rt_id !== null && target.rt_id === me.rt_id
  }
  if (role === 'admin_rw') {
    return target.role === 'warga' && me.rw_id !== null && target.rw_id === me.rw_id
  }
  return false
}

async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const { data, error } = await service.from(table).select(columns)
  if (error) throw new Error(`Gagal membaca ${table}: ${error.message}`)
  return (data ?? []) as T[]
}

function round2(value: number) {
  return Math.round(value * 100) / 100
}

function toWibDate(iso: string) {
  const parts = wibFormatter.formatToParts(new Date(iso))
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${pick('year')}-${pick('month')}-${pick('day')}`
}

function slaPersen(status: string, stageEnteredAt: string) {
  if (!['menunggu_rt', 'menunggu_rw', 'menunggu_pusat'].includes(status)) return null
  const duration = status === 'menunggu_pusat' ? 48 : 24
  return ((Date.now() - new Date(stageEnteredAt).getTime()) / 3_600_000 / duration) * 100
}

async function rpcCall<T = Record<string, unknown>>(
  client: SbClient,
  fn: string,
  args: Record<string, unknown>,
): Promise<RpcEnvelope<T>> {
  const res = await client.rpc(fn, args)
  return {
    data: (res.data ?? null) as unknown as T | null,
    error: res.error ? { message: res.error.message } : null,
  }
}

function expectRpcError(name: string, res: RpcEnvelope<unknown>, code: string) {
  record(name, Boolean(res.error && res.error.message.includes(`${code}|`)), res.error?.message ?? 'tidak menghasilkan error')
}

function expectRpcOk<T>(name: string, res: RpcEnvelope<T>) {
  const ok = !res.error && res.data !== null
  record(name, ok, res.error?.message ?? 'data null')
  return ok
}

async function fetchFresh(): Promise<FreshRows> {
  const [surat, pengaduan, bansos, aset, audits] = await Promise.all([
    fetchAll<SuratDb>(
      'surat_pengajuan',
      'id, kode_resi, warga_id, status, stage_entered_at, submitted_at, nomor_surat, kode_verifikasi',
    ),
    fetchAll<PengaduanDb>('pengaduan', 'id, kode_resi, warga_id, status, stage_entered_at, submitted_at, kategori'),
    fetchAll<RowBase>('bansos_pendaftaran', 'id, kode_resi, warga_id, status, stage_entered_at, submitted_at'),
    fetchAll<RowBase>('peminjaman_aset', 'id, kode_resi, warga_id, status, stage_entered_at, submitted_at'),
    fetchAll<AuditDb>('audit_log', 'id, jenis_layanan, pengajuan_id, aksi, tahap, actor_nama, created_at'),
  ])
  return { surat, pengaduan, bansos, aset, audits }
}

function buildUnified(fresh: FreshRows): UnifiedRow[] {
  const auditsByKey = new Map<string, AuditDb[]>()
  for (const audit of fresh.audits) {
    const key = `${audit.jenis_layanan}|${audit.pengajuan_id}`
    const list = auditsByKey.get(key)
    if (list) list.push(audit)
    else auditsByKey.set(key, [audit])
  }
  const rows: UnifiedRow[] = []
  const add = (jenis: keyof typeof MODULE_CONFIG, list: RowBase[]) => {
    const cfg = MODULE_CONFIG[jenis]
    for (const row of list) {
      const success = (cfg.finalStatuses as readonly string[]).includes(row.status)
      const ditolak = row.status === 'ditolak'
      let decisionAt: number | null = null
      if (success || ditolak) {
        const action = success ? cfg.successAction : 'ditolak'
        const matches = (auditsByKey.get(`${jenis}|${row.id}`) ?? [])
          .filter((audit) => audit.aksi === action)
          .map((audit) => new Date(audit.created_at).getTime())
        if (matches.length > 0) decisionAt = Math.min(...matches)
      }
      rows.push({
        ...row,
        jenis,
        success,
        ditolak,
        decision_at: decisionAt,
        kategori: (row as RowBase & { kategori?: string }).kategori ?? null,
      })
    }
  }
  add('surat', fresh.surat)
  add('pengaduan', fresh.pengaduan)
  add('bansos', fresh.bansos)
  add('aset', fresh.aset)
  return rows
}

async function cleanup() {
  if (state.fixturePengaduanId) {
    await service.from('pengaduan').delete().eq('id', state.fixturePengaduanId)
  }
  if (state.fixturePath) {
    await service.storage.from('pengaduan-foto').remove([state.fixturePath])
  }
  for (const item of state.attemptedResi) {
    await service.from(item.table).delete().eq('kode_resi', item.kodeResi)
  }
  await service.from('audit_log').delete().eq('catatan', state.auditMarker)
  const createdAll = [
    ...state.createdIds.surat,
    ...state.createdIds.pengaduan,
    ...state.createdIds.bansos,
    ...state.createdIds.aset,
  ]
  if (createdAll.length > 0) {
    await service.from('audit_log').delete().in('pengajuan_id', createdAll)
  }
  if (state.createdIds.surat.length > 0) {
    await service.from('surat_pengajuan').delete().in('id', state.createdIds.surat)
  }
  if (state.createdIds.pengaduan.length > 0) {
    await service.from('pengaduan').delete().in('id', state.createdIds.pengaduan)
  }
  if (state.createdIds.bansos.length > 0) {
    await service.from('bansos_pendaftaran').delete().in('id', state.createdIds.bansos)
  }
  if (state.createdIds.aset.length > 0) {
    await service.from('peminjaman_aset').delete().in('id', state.createdIds.aset)
  }
  if (state.createdAsetIds.length > 0) {
    await service.from('aset').delete().in('id', state.createdAsetIds)
  }
  if (state.createdProgramIds.length > 0) {
    await service.from('bansos_program').delete().in('id', state.createdProgramIds)
  }
  if (state.counterSnapshot) {
    await service.from('nomor_surat_counter').delete().not('jenis_surat_kode', 'is', null)
    if (state.counterSnapshot.length > 0) {
      await service.from('nomor_surat_counter').insert(state.counterSnapshot)
    }
  }
}

async function main() {
  const anonClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const profiles = await fetchAll<ProfileLite>('profiles', 'id, rt_id, rw_id, role, nama_lengkap')
  const profilesById = new Map(profiles.map((row) => [row.id, row]))

  const transRows = {} as Record<(typeof TRANSAKSI_TABLES)[number], PengajuanRow[]>
  const rowsByJenis = new Map<string, Map<string, PengajuanRow>>()
  for (const table of TRANSAKSI_TABLES) {
    const rows = await fetchAll<PengajuanRow>(table, 'id, warga_id, kode_resi, status, updated_at')
    transRows[table] = rows
    rowsByJenis.set(table, new Map(rows.map((row) => [row.id, row])))
  }
  const audits = await fetchAll<AuditLite>('audit_log', 'id, jenis_layanan, pengajuan_id, catatan')

  const masterValues = new Map<string, Set<string>>()
  for (const [table, column] of Object.entries(MASTER_COLUMNS)) {
    const rows = await fetchAll<Record<string, unknown>>(table, column)
    masterValues.set(table, new Set(rows.map((row) => String(row[column]))))
  }

  const ACCOUNTS: { label: string; email: string; role: Role }[] = [
    { label: 'Warga 1 (Budi)', email: 'warga1@ladesa.demo', role: 'warga' },
    { label: 'Warga 2 (Siti)', email: 'warga2@ladesa.demo', role: 'warga' },
    { label: 'Admin RT 001', email: 'admin.rt001@ladesa.demo', role: 'admin_rt' },
    { label: 'Admin RT 003', email: 'admin.rt003@ladesa.demo', role: 'admin_rt' },
    { label: 'Admin RW 01', email: 'admin.rw01@ladesa.demo', role: 'admin_rw' },
    { label: 'Admin RW 02', email: 'admin.rw02@ladesa.demo', role: 'admin_rw' },
    { label: 'Admin Pusat', email: 'admin.pusat@ladesa.demo', role: 'admin_pusat' },
  ]

  const sessions = new Map<
    string,
    { client: SbClient; label: string; role: Role; userId: string; profile: ProfileLite }
  >()

  for (const account of ACCOUNTS) {
    const client = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const { error: loginError } = await client.auth.signInWithPassword({
      email: account.email,
      password: demoPassword,
    })
    if (loginError) {
      throw new Error(`Login ${account.label} gagal (${loginError.message}). Pastikan npm run seed sudah dijalankan.`)
    }
    const { data: userData, error: userError } = await client.auth.getUser()
    if (userError || !userData.user) throw new Error(`Gagal membaca sesi ${account.label}.`)
    const profile = profilesById.get(userData.user.id)
    if (!profile) throw new Error(`Profil ${account.label} tidak ditemukan. Jalankan npm run seed.`)
    sessions.set(account.email, {
      client,
      label: account.label,
      role: account.role,
      userId: userData.user.id,
      profile,
    })
  }
  const sessionFor = (email: string) => {
    const session = sessions.get(email)
    if (!session) throw new Error(`Sesi ${email} tidak ditemukan`)
    return session
  }

  try {
    for (const table of TABLES_ALL) {
      const res = await anonClient.from(table).select('*', { count: 'exact', head: true })
      const denied = Boolean(res.error) || !res.count || res.count === 0
      record(`anon ditolak baca ${table}`, denied, res.error ? '' : `count=${res.count}`)
    }

    for (const account of ACCOUNTS) {
      const session = sessionFor(account.email)
      const { client, label, role, profile, userId } = session

      const profileRes = await client.from('profiles').select('id')
      const actualProfiles = ((profileRes.data ?? []) as { id: string }[]).map((row) => row.id)
      const expectedProfiles = new Set(
        profiles.filter((target) => profileVisible(target, profile, role)).map((target) => target.id),
      )
      record(
        `${label} hanya melihat profil berhak`,
        !profileRes.error && sameSet(actualProfiles, expectedProfiles),
        profileRes.error?.message ?? `expected=${expectedProfiles.size} actual=${actualProfiles.length}`,
      )

      for (const [table, column] of Object.entries(MASTER_COLUMNS)) {
        const res = await client.from(table).select(column)
        const actual = ((res.data ?? []) as unknown as Record<string, unknown>[]).map((row) => String(row[column]))
        const expected = masterValues.get(table) ?? new Set<string>()
        record(
          `${label} dapat membaca master ${table}`,
          !res.error && sameSet(actual, expected),
          res.error?.message ?? `expected=${expected.size} actual=${actual.length}`,
        )
      }

      for (const table of TRANSAKSI_TABLES) {
        const res = await client.from(table).select('id')
        const actual = ((res.data ?? []) as { id: string }[]).map((row) => row.id)
        const expected = new Set(
          transRows[table]
            .filter((row) => wargaVisible(row.warga_id, profile, role, profilesById))
            .map((row) => row.id),
        )
        record(
          `${label} SELECT ${table} sesuai hak`,
          !res.error && sameSet(actual, expected),
          res.error?.message ?? `expected=${expected.size} actual=${actual.length}`,
        )
      }

      const expectedAudits = new Set(
        audits
          .filter((audit) => {
            const table = JENIS_TO_TABLE[audit.jenis_layanan]
            if (!table) return false
            const row = rowsByJenis.get(table)?.get(audit.pengajuan_id)
            return row ? wargaVisible(row.warga_id, profile, role, profilesById) : false
          })
          .map((audit) => String(audit.id)),
      )
      const auditRes = await client.from('audit_log').select('id')
      const actualAudits = ((auditRes.data ?? []) as { id: number | string }[]).map((row) => String(row.id))
      record(
        `${label} SELECT audit_log sesuai hak`,
        !auditRes.error && sameSet(actualAudits, expectedAudits),
        auditRes.error?.message ?? `expected=${expectedAudits.size} actual=${actualAudits.length}`,
      )

      const expectedTotal = TRANSAKSI_TABLES.reduce(
        (sum, table) =>
          sum +
          transRows[table].filter((row) => wargaVisible(row.warga_id, profile, role, profilesById)).length,
        0,
      )
      record(`${label} memiliki data pengajuan terlihat`, expectedTotal > 0, `total terlihat=${expectedTotal} userId=${userId}`)
    }

    const budiId = sessionFor('warga1@ladesa.demo').userId
    const sitiId = sessionFor('warga2@ladesa.demo').userId
    const budiSurat = transRows.surat_pengajuan.find((row) => row.warga_id === budiId)
    const sitiSurat = transRows.surat_pengajuan.find((row) => row.warga_id === sitiId)
    if (!budiSurat || !sitiSurat) throw new Error('Data seed surat untuk Warga 1 atau Warga 2 tidak ditemukan.')

    const crossChecks: { label: string; email: string; targetId: string; expectEmpty: boolean }[] = [
      { label: 'Warga 1 tidak melihat surat Warga 2', email: 'warga1@ladesa.demo', targetId: sitiSurat.id, expectEmpty: true },
      { label: 'Admin RT 001 tidak melihat surat RT 003', email: 'admin.rt001@ladesa.demo', targetId: sitiSurat.id, expectEmpty: true },
      { label: 'Admin RT 003 tidak melihat surat RT 001', email: 'admin.rt003@ladesa.demo', targetId: budiSurat.id, expectEmpty: true },
      { label: 'Admin RW 01 tidak melihat surat RW 02', email: 'admin.rw01@ladesa.demo', targetId: sitiSurat.id, expectEmpty: true },
      { label: 'Admin RW 02 tidak melihat surat RW 01', email: 'admin.rw02@ladesa.demo', targetId: budiSurat.id, expectEmpty: true },
      { label: 'Admin Pusat melihat surat semua wilayah', email: 'admin.pusat@ladesa.demo', targetId: sitiSurat.id, expectEmpty: false },
    ]
    for (const check of crossChecks) {
      const session = sessionFor(check.email)
      const res = await session.client.from('surat_pengajuan').select('id').eq('id', check.targetId)
      const length = (res.data ?? []).length
      const ok = !res.error && (check.expectEmpty ? length === 0 : length === 1)
      record(check.label, ok, res.error?.message ?? `rows=${length}`)
    }

    const nowIso = new Date().toISOString()
    const budiSession = sessionFor('warga1@ladesa.demo')
    const pusatSession = sessionFor('admin.pusat@ladesa.demo')

    const programs = await fetchAll<{ id: string }>('bansos_program', 'id')
    const asets = await fetchAll<{ id: string }>('aset', 'id')
    const registrations = await fetchAll<{ program_id: string; warga_id: string }>(
      'bansos_pendaftaran',
      'program_id, warga_id',
    )
    if (programs.length === 0 || asets.length === 0) throw new Error('Data seed program bansos/aset tidak ditemukan.')
    const freeProgram = programs.find(
      (program) => !registrations.some((reg) => reg.program_id === program.id && reg.warga_id === budiId),
    )
    if (!freeProgram) throw new Error('Tidak ada program bansos yang belum didaftari Warga 1 untuk uji tulis.')

    const insertPayloads: Record<(typeof TRANSAKSI_TABLES)[number], Record<string, unknown>> = {
      surat_pengajuan: {
        kode_resi: makeResi('SRT'),
        warga_id: budiId,
        jenis_surat_kode: 'SKD',
        status: 'menunggu_rt',
        data: {
          keperluan: 'Uji tulis langsung',
          alamat_domisili: 'Alamat sementara untuk pengujian RLS.',
          lama_menetap_tahun: 1,
          konfirmasi_persyaratan: true,
        },
        stage_entered_at: nowIso,
        submitted_at: nowIso,
      },
      pengaduan: {
        kode_resi: makeResi('ADU'),
        warga_id: budiId,
        kategori: 'Lainnya',
        judul: 'Uji tulis langsung',
        deskripsi: 'Data sementara untuk menguji penolakan tulis langsung pengaduan.',
        status: 'menunggu_rt',
        stage_entered_at: nowIso,
        submitted_at: nowIso,
      },
      bansos_pendaftaran: {
        kode_resi: makeResi('BNS'),
        program_id: freeProgram.id,
        warga_id: budiId,
        alasan: 'Alasan sementara untuk menguji penolakan tulis langsung pendaftaran bansos.',
        penghasilan: 1000000,
        tanggungan: 1,
        status: 'menunggu_rt',
        stage_entered_at: nowIso,
        submitted_at: nowIso,
      },
      peminjaman_aset: {
        kode_resi: makeResi('ASET'),
        aset_id: asets[0].id,
        warga_id: budiId,
        jumlah: 1,
        tanggal_mulai: wibDate(0),
        tanggal_selesai: wibDate(1),
        keperluan: 'Keperluan sementara untuk menguji penolakan tulis langsung peminjaman.',
        status: 'menunggu_rt',
        stage_entered_at: nowIso,
        submitted_at: nowIso,
      },
    }

    for (const table of TRANSAKSI_TABLES) {
      const row = transRows[table].find((item) => item.warga_id === budiId)
      if (!row) throw new Error(`Data seed ${table} milik Warga 1 tidak ditemukan.`)
      const payload = insertPayloads[table]
      state.attemptedResi.push({ table, kodeResi: String(payload.kode_resi) })

      const insertRes = await budiSession.client.from(table).insert(payload)
      record(
        `Warga 1 INSERT langsung ke ${table} ditolak`,
        Boolean(insertRes.error),
        insertRes.error ? '' : 'insert berhasil tanpa error',
      )

      const probe = new Date(Date.now() + 1000).toISOString()
      const updateSelf = await budiSession.client
        .from(table)
        .update({ updated_at: probe })
        .eq('id', row.id)
        .select('id')
      const afterSelf = await service.from(table).select('updated_at').eq('id', row.id).single()
      const selfUnchanged = !afterSelf.error && afterSelf.data?.updated_at === row.updated_at
      record(
        `Warga 1 UPDATE langsung baris sendiri ${table} ditolak`,
        Boolean(updateSelf.error) ||
          (Array.isArray(updateSelf.data) && updateSelf.data.length === 0) ||
          selfUnchanged,
        updateSelf.error?.message ?? `updated_at berubah=${!selfUnchanged}`,
      )

      const updatePusat = await pusatSession.client
        .from(table)
        .update({ updated_at: probe })
        .eq('id', row.id)
        .select('id')
      const afterPusat = await service.from(table).select('updated_at').eq('id', row.id).single()
      const pusatUnchanged = !afterPusat.error && afterPusat.data?.updated_at === row.updated_at
      record(
        `Admin Pusat UPDATE langsung ${table} ditolak`,
        Boolean(updatePusat.error) ||
          (Array.isArray(updatePusat.data) && updatePusat.data.length === 0) ||
          pusatUnchanged,
        updatePusat.error?.message ?? `updated_at berubah=${!pusatUnchanged}`,
      )

      const deleteRes = await pusatSession.client.from(table).delete().eq('id', row.id).select('id')
      const afterDelete = await service.from(table).select('id').eq('id', row.id).single()
      const stillExists = !afterDelete.error && Boolean(afterDelete.data)
      record(
        `Admin Pusat DELETE langsung ${table} ditolak`,
        (Boolean(deleteRes.error) ||
          (Array.isArray(deleteRes.data) && deleteRes.data.length === 0)) &&
          stillExists,
        deleteRes.error?.message ?? `masih ada=${stillExists}`,
      )
    }

    const auditTarget = audits[0]
    if (!auditTarget) throw new Error('Data seed audit_log tidak ditemukan.')
    const auditInsertPayload = {
      jenis_layanan: 'surat',
      pengajuan_id: budiSurat.id,
      actor_id: budiId,
      actor_peran: 'warga',
      actor_nama: 'Uji RLS',
      aksi: 'diajukan',
      tahap: null,
      catatan: state.auditMarker,
    }
    const auditInsertWarga = await budiSession.client.from('audit_log').insert(auditInsertPayload)
    record(
      'Warga 1 INSERT langsung ke audit_log ditolak',
      Boolean(auditInsertWarga.error),
      auditInsertWarga.error ? '' : 'insert berhasil tanpa error',
    )
    const auditInsertPusat = await pusatSession.client.from('audit_log').insert(auditInsertPayload)
    record(
      'Admin Pusat INSERT langsung ke audit_log ditolak',
      Boolean(auditInsertPusat.error),
      auditInsertPusat.error ? '' : 'insert berhasil tanpa error',
    )

    const auditUpdate = await pusatSession.client
      .from('audit_log')
      .update({ catatan: state.auditMarker })
      .eq('id', auditTarget.id)
      .select('id')
    const afterAuditUpdate = await service.from('audit_log').select('catatan').eq('id', auditTarget.id).single()
    const auditCatatanSame = !afterAuditUpdate.error && afterAuditUpdate.data?.catatan === auditTarget.catatan
    record(
      'Admin Pusat UPDATE audit_log ditolak',
      (Boolean(auditUpdate.error) ||
        (Array.isArray(auditUpdate.data) && auditUpdate.data.length === 0)) &&
        auditCatatanSame,
      auditUpdate.error?.message ?? `catatan berubah=${!auditCatatanSame}`,
    )

    const auditDelete = await pusatSession.client.from('audit_log').delete().eq('id', auditTarget.id).select('id')
    const afterAuditDelete = await service.from('audit_log').select('id').eq('id', auditTarget.id).single()
    const auditStillExists = !afterAuditDelete.error && Boolean(afterAuditDelete.data)
    record(
      'Admin Pusat DELETE audit_log ditolak',
      (Boolean(auditDelete.error) ||
        (Array.isArray(auditDelete.data) && auditDelete.data.length === 0)) &&
        auditStillExists,
      auditDelete.error?.message ?? `masih ada=${auditStillExists}`,
    )

    const counterRes = await pusatSession.client.from('nomor_surat_counter').select('jenis_surat_kode')
    record(
      'Admin Pusat tidak dapat membaca langsung nomor_surat_counter',
      Boolean(counterRes.error) || (counterRes.data ?? []).length === 0,
      counterRes.error?.message ?? `rows=${(counterRes.data ?? []).length}`,
    )

    const cBudi = budiSession.client
    const cSiti = sessionFor('warga2@ladesa.demo').client
    const cRt1 = sessionFor('admin.rt001@ladesa.demo').client
    const cRt3 = sessionFor('admin.rt003@ladesa.demo').client
    const cRw1 = sessionFor('admin.rw01@ladesa.demo').client
    const cRw2 = sessionFor('admin.rw02@ladesa.demo').client
    const cPusat = pusatSession.client

    type RpcCreate = { id: string; kode_resi: string; status: string }
    type RpcTransition = { id: string; status: string }
    type RpcId = { id: string }
    type LayananPublikData = {
      desa: { nama: string; kecamatan: string; kabupaten: string; penandatangan: string }
      sla: { rt: number; rw: number; pusat: number }
      jenis_surat: { kode: string; nama: string; deskripsi: string; persyaratan: string[] }[]
      layanan: { kode: string; nama: string; deskripsi: string }[]
    }
    type ProgramPublikItem = {
      id: string
      nama: string
      kategori: string
      deskripsi: string
      syarat: string[]
      kuota: number
      terisi: number
      sisa: number
      periode_mulai: string
      periode_selesai: string
      dibuka: boolean
    }
    type AsetPublikItem = {
      id: string
      nama: string
      kategori: string
      deskripsi: string
      stok_total: number
      kondisi: string
      aktif: boolean
    }
    type VerifikasiResult = {
      ditemukan: boolean
      jenis_kode?: string
      jenis_nama?: string
      nomor_surat?: string
      tanggal_terbit?: string
      desa?: string
      nama_disamarkan?: string
    }
    type LacakResult = {
      ditemukan: boolean
      jenis_layanan?: string
      kode_resi?: string
      status?: string
      linimasa?: { tahap: string | null; aksi: string; waktu: string }[]
    }
    type KetersediaanData = { stok_total: number; terpakai: number; tersedia: number; aktif: boolean }
    type StatistikPublikData = {
      per_modul: Record<string, { total: number; final_sukses: number }>
      total: number
      rata_rata_jam: number | null
      tingkat_persetujuan: number | null
      pengaduan_per_kategori: { kategori: string; total: number; selesai: number }[]
    }
    type StatistikWilayahData = {
      lingkup: { tipe: string; kode: string; nama: string }
      menunggu: { surat: number; pengaduan: number; bansos: number; aset: number; total: number }
      mendekati_tenggat: number
      terlambat: number
      selesai_30_hari: number
    }
    type StatistikDasborData = {
      kpi: {
        per_modul: Record<string, { total: number; menunggu_pusat: number; terlambat: number; selesai: number }>
        total: number
        menunggu_pusat: number
        terlambat_aktif: number
        selesai: number
        rata_rata_jam: number | null
        tingkat_persetujuan: number | null
      }
      beban_kerja: {
        tipe: string
        kode: string
        nama: string
        rw_kode: string
        total: number
        menunggu: number
        rata_rata_respons_jam: number | null
      }[]
      tren_30_hari: { tanggal: string; jumlah: number }[]
      distribusi_status: { layanan: string; status: string; jumlah: number }[]
      terlambat_aktif: {
        jenis_layanan: string
        id: string
        kode_resi: string
        status: string
        tahap: string | null
        stage_entered_at: string
        nama_pemohon: string
        rt_kode: string | null
        rw_kode: string | null
      }[]
      aktivitas_terbaru: {
        id: number
        jenis_layanan: string
        pengajuan_id: string
        kode_resi: string | null
        aksi: string
        tahap: string | null
        actor_nama: string | null
        waktu: string
      }[]
    }

    state.counterSnapshot = await fetchAll<{ jenis_surat_kode: string; tahun: number; terakhir: number }>(
      'nomor_surat_counter',
      'jenis_surat_kode, tahun, terakhir',
    )

    const asetData1 = {
      nama: 'Tenda Uji RPC',
      kategori: 'Tenda & Perlengkapan Acara',
      deskripsi: 'Aset uji otomatis untuk pengujian RPC peminjaman.',
      stok_total: 2,
      kondisi: 'Baik',
    }
    expectRpcError(
      'Warga ditolak memanggil kelola_aset',
      await rpcCall(cBudi, 'kelola_aset', { p_mode: 'buat', p_id: null, p_data: asetData1 }),
      'AKSES_DITOLAK',
    )
    const asetCreate = await rpcCall<RpcId>(cPusat, 'kelola_aset', {
      p_mode: 'buat',
      p_id: null,
      p_data: asetData1,
    })
    expectRpcOk('Admin Pusat membuat aset uji via RPC', asetCreate)
    const asetTestId = asetCreate.data?.id ?? ''
    if (asetTestId) state.createdAsetIds.push(asetTestId)
    const asetUbah = await rpcCall(cPusat, 'kelola_aset', {
      p_mode: 'ubah',
      p_id: asetTestId,
      p_data: { ...asetData1, nama: 'Tenda Uji RPC Diubah' },
    })
    expectRpcOk('Admin Pusat mengubah aset uji via RPC', asetUbah)
    const asetAfterUbah = await service.from('aset').select('nama, stok_total').eq('id', asetTestId).maybeSingle()
    record(
      'Perubahan aset uji tersimpan',
      !asetAfterUbah.error && asetAfterUbah.data?.nama === 'Tenda Uji RPC Diubah',
      asetAfterUbah.error?.message ?? String(asetAfterUbah.data?.nama),
    )
    expectRpcOk(
      'Admin Pusat menonaktifkan aset uji',
      await rpcCall(cPusat, 'kelola_aset', { p_mode: 'nonaktif', p_id: asetTestId, p_data: {} }),
    )
    const asetNonaktif = await service.from('aset').select('aktif').eq('id', asetTestId).maybeSingle()
    expectRpcOk(
      'Admin Pusat mengaktifkan aset uji',
      await rpcCall(cPusat, 'kelola_aset', { p_mode: 'aktifkan', p_id: asetTestId, p_data: {} }),
    )
    const asetAktif = await service.from('aset').select('aktif').eq('id', asetTestId).maybeSingle()
    record(
      'Status aktif aset uji berubah sesuai mode',
      !asetNonaktif.error && asetNonaktif.data?.aktif === false && !asetAktif.error && asetAktif.data?.aktif === true,
      `nonaktif=${asetNonaktif.data?.aktif} aktif=${asetAktif.data?.aktif}`,
    )
    const asetStok1Create = await rpcCall<RpcId>(cPusat, 'kelola_aset', {
      p_mode: 'buat',
      p_id: null,
      p_data: {
        nama: 'Kursi Uji RPC Stok 1',
        kategori: 'Furnitur',
        deskripsi: 'Aset uji stok satu untuk pengujian kuota peminjaman.',
        stok_total: 1,
        kondisi: 'Baik',
      },
    })
    expectRpcOk('Admin Pusat membuat aset uji stok 1', asetStok1Create)
    const asetStok1Id = asetStok1Create.data?.id ?? ''
    if (asetStok1Id) state.createdAsetIds.push(asetStok1Id)

    const programPayload = {
      nama: 'Program Uji RPC A',
      kategori: 'Sembako',
      deskripsi: 'Program uji otomatis untuk pengujian RPC bansos.',
      syarat: ['KTP', 'KK'],
      kuota: 2,
      periode_mulai: wibDate(-5),
      periode_selesai: wibDate(20),
    }
    expectRpcError(
      'Warga ditolak memanggil kelola_program_bansos',
      await rpcCall(cBudi, 'kelola_program_bansos', { p_mode: 'buat', p_id: null, p_data: programPayload }),
      'AKSES_DITOLAK',
    )
    const program1Create = await rpcCall<RpcId>(cPusat, 'kelola_program_bansos', {
      p_mode: 'buat',
      p_id: null,
      p_data: programPayload,
    })
    expectRpcOk('Admin Pusat membuat program bansos uji', program1Create)
    const program1Id = program1Create.data?.id ?? ''
    if (program1Id) state.createdProgramIds.push(program1Id)
    const program1Row = await service
      .from('bansos_program')
      .select('dibuka, kuota, nama')
      .eq('id', program1Id)
      .maybeSingle()
    record(
      'Program bansos uji dibuat tertutup dengan kuota sesuai',
      !program1Row.error && program1Row.data?.dibuka === false && program1Row.data?.kuota === 2,
      program1Row.error?.message ?? `dibuka=${program1Row.data?.dibuka} kuota=${program1Row.data?.kuota}`,
    )
    expectRpcOk(
      'Admin Pusat mengubah program sebelum ada pendaftaran',
      await rpcCall(cPusat, 'kelola_program_bansos', {
        p_mode: 'ubah',
        p_id: program1Id,
        p_data: { ...programPayload, nama: 'Program Uji RPC A Diubah' },
      }),
    )
    expectRpcOk(
      'Admin Pusat membuka program bansos uji',
      await rpcCall(cPusat, 'kelola_program_bansos', { p_mode: 'buka', p_id: program1Id, p_data: {} }),
    )
    const program1BukaRow = await service.from('bansos_program').select('dibuka').eq('id', program1Id).maybeSingle()
    record('Program bansos uji berstatus dibuka', program1BukaRow.data?.dibuka === true, program1BukaRow.error?.message)

    const createOpenProgram = async (nama: string, kuota: number) => {
      const created = await rpcCall<RpcId>(cPusat, 'kelola_program_bansos', {
        p_mode: 'buat',
        p_id: null,
        p_data: { ...programPayload, nama, kuota },
      })
      expectRpcOk(`Admin Pusat membuat program ${nama}`, created)
      const id = created.data?.id ?? ''
      if (id) state.createdProgramIds.push(id)
      expectRpcOk(
        `Admin Pusat membuka program ${nama}`,
        await rpcCall(cPusat, 'kelola_program_bansos', { p_mode: 'buka', p_id: id, p_data: {} }),
      )
      return id
    }
    const program2Id = await createOpenProgram('Program Uji RPC Kuota 1', 1)
    const program3Id = await createOpenProgram('Program Uji RPC Konkurensi', 1)

    const layananRes = await rpcCall<LayananPublikData>(anonClient, 'layanan_publik', {})
    expectRpcOk('anon dapat memanggil layanan_publik', layananRes)
    const layanan = layananRes.data
    record(
      'layanan_publik memuat profil desa, SLA, 6 jenis surat, 4 layanan',
      Boolean(
        layanan &&
          layanan.desa.nama === 'Desa Sumbermakmur' &&
          layanan.desa.kecamatan === 'Sukamaju' &&
          layanan.desa.kabupaten === 'Cendana' &&
          layanan.desa.penandatangan.length > 0 &&
          layanan.sla.rt === 24 &&
          layanan.sla.rw === 24 &&
          layanan.sla.pusat === 48 &&
          layanan.jenis_surat.length === 6 &&
          layanan.layanan.length === 4,
      ),
      layanan ? `jenis=${layanan.jenis_surat.length} layanan=${layanan.layanan.length}` : '',
    )

    const asetPublikRes = await rpcCall<AsetPublikItem[]>(anonClient, 'aset_publik', {})
    expectRpcOk('anon dapat memanggil aset_publik', asetPublikRes)
    const activeAsetCount = (await service.from('aset').select('id').eq('aktif', true)).data?.length ?? 0
    const asetPublik = asetPublikRes.data ?? []
    record(
      'aset_publik hanya memuat aset aktif',
      asetPublik.length === activeAsetCount && asetPublik.every((item) => item.aktif === true),
      `rpc=${asetPublik.length} aktif=${activeAsetCount}`,
    )

    const programPublikRes = await rpcCall<ProgramPublikItem[]>(anonClient, 'program_bansos_publik', {})
    expectRpcOk('anon dapat memanggil program_bansos_publik', programPublikRes)
    const programPublik = programPublikRes.data ?? []
    const program1Publik = programPublik.find((item) => item.id === program1Id)
    record(
      'program_bansos_publik memuat field kuota/terisi/sisa/syarat',
      Boolean(
        program1Publik &&
          program1Publik.kuota === 2 &&
          program1Publik.terisi === 0 &&
          program1Publik.sisa === 2 &&
          Array.isArray(program1Publik.syarat),
      ),
      program1Publik ? JSON.stringify(program1Publik) : 'program uji tidak ada',
    )

    const skuData1 = {
      nama_usaha: 'Usaha Uji A',
      jenis_usaha: 'Perdagangan',
      alamat_usaha: 'Jl. Uji Raya No. 1, RT 001 / RW 01',
      lama_usaha_tahun: 3,
      jumlah_karyawan: 2,
      konfirmasi_persyaratan: true,
    }
    const skuData2 = { ...skuData1, nama_usaha: 'Usaha Uji A Diperbaiki' }
    const skdData = {
      keperluan: 'Pengurusan administrasi kependudukan',
      alamat_domisili: 'Jl. Melati No. 1, RT 001 / RW 01, Desa Sumbermakmur',
      lama_menetap_tahun: 5,
      konfirmasi_persyaratan: true,
    }

    const suratA = await rpcCall<RpcCreate>(cBudi, 'ajukan_surat', { p_jenis_kode: 'SKU', p_data: skuData1 })
    expectRpcOk('Warga 1 mengajukan surat SKU via RPC', suratA)
    const suratAId = suratA.data?.id ?? ''
    const suratAKode = suratA.data?.kode_resi ?? ''
    if (suratAId) state.createdIds.surat.push(suratAId)
    record(
      'Kode resi surat berformat baku',
      /^LDS-SRT-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(suratAKode),
      suratAKode,
    )
    expectRpcError(
      'ajukan_surat menolak jenis surat tak dikenal',
      await rpcCall(cBudi, 'ajukan_surat', { p_jenis_kode: 'NGX', p_data: skuData1 }),
      'INPUT_TIDAK_VALID',
    )
    expectRpcError(
      'ajukan_surat menolak konfirmasi persyaratan false',
      await rpcCall(cBudi, 'ajukan_surat', {
        p_jenis_kode: 'SKU',
        p_data: { ...skuData1, konfirmasi_persyaratan: false },
      }),
      'INPUT_TIDAK_VALID',
    )
    expectRpcError(
      'ajukan_surat menolak field wajib kosong',
      await rpcCall(cBudi, 'ajukan_surat', { p_jenis_kode: 'SKU', p_data: { ...skuData1, nama_usaha: '' } }),
      'INPUT_TIDAK_VALID',
    )
    expectRpcError(
      'ajukan_surat menolak tanggal lahir di masa depan',
      await rpcCall(cBudi, 'ajukan_surat', {
        p_jenis_kode: 'SKL',
        p_data: {
          nama_anak: 'Anak Uji',
          jenis_kelamin: 'Laki-laki',
          tanggal_lahir: wibDate(1),
          tempat_lahir: 'Desa Sumbermakmur',
          nama_ayah: 'Ayah Uji',
          nama_ibu: 'Ibu Uji',
          konfirmasi_persyaratan: true,
        },
      }),
      'TANGGAL_TIDAK_VALID',
    )

    expectRpcError(
      'Admin RT 003 ditolak memproses surat RT 001',
      await rpcCall(cRt3, 'aksi_surat', { p_id: suratAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )
    expectRpcError(
      'Admin RW 01 ditolak memproses tahap RT',
      await rpcCall(cRw1, 'aksi_surat', { p_id: suratAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )
    expectRpcError(
      'Warga ditolak memanggil RPC aksi admin',
      await rpcCall(cBudi, 'aksi_surat', { p_id: suratAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )

    expectRpcError(
      'minta_revisi surat tanpa catatan ditolak',
      await rpcCall(cRt1, 'aksi_surat', { p_id: suratAId, p_aksi: 'minta_revisi', p_catatan: '' }),
      'CATATAN_WAJIB',
    )
    expectRpcError(
      'minta_revisi surat dengan catatan pendek ditolak',
      await rpcCall(cRt1, 'aksi_surat', { p_id: suratAId, p_aksi: 'minta_revisi', p_catatan: 'pendek' }),
      'CATATAN_WAJIB',
    )
    const revisiSuratA = await rpcCall<RpcTransition>(cRt1, 'aksi_surat', {
      p_id: suratAId,
      p_aksi: 'minta_revisi',
      p_catatan: 'Mohon perbaiki data usaha pemohon.',
    })
    expectRpcOk('Admin RT 001 meminta revisi surat', revisiSuratA)
    const suratARevisiRow = await service
      .from('surat_pengajuan')
      .select('status, return_stage')
      .eq('id', suratAId)
      .maybeSingle()
    record(
      'Surat A berstatus revisi dengan return_stage rt',
      !suratARevisiRow.error && suratARevisiRow.data?.status === 'revisi' && suratARevisiRow.data?.return_stage === 'rt',
      suratARevisiRow.error?.message,
    )
    expectRpcError(
      'Warga 2 ditolak mengirim revisi surat Warga 1',
      await rpcCall(cSiti, 'kirim_revisi', { p_jenis: 'surat', p_id: suratAId, p_data: skuData2 }),
      'AKSES_DITOLAK',
    )
    const kirimRevisiA = await rpcCall<RpcTransition>(cBudi, 'kirim_revisi', {
      p_jenis: 'surat',
      p_id: suratAId,
      p_data: skuData2,
    })
    expectRpcOk('Warga 1 mengirim revisi surat', kirimRevisiA)
    record(
      'Status surat kembali menunggu_rt setelah revisi',
      kirimRevisiA.data?.status === 'menunggu_rt',
      kirimRevisiA.data?.status,
    )
    const suratASetelahRevisi = await service
      .from('surat_pengajuan')
      .select('data, return_stage')
      .eq('id', suratAId)
      .maybeSingle()
    record(
      'Data revisi surat tersimpan dan return_stage kosong',
      !suratASetelahRevisi.error &&
        suratASetelahRevisi.data?.return_stage === null &&
        (suratASetelahRevisi.data?.data as Record<string, unknown> | undefined)?.nama_usaha === 'Usaha Uji A Diperbaiki',
      suratASetelahRevisi.error?.message,
    )

    const setujuiSuratArt = await rpcCall<RpcTransition>(cRt1, 'aksi_surat', {
      p_id: suratAId,
      p_aksi: 'setujui',
      p_catatan: null,
    })
    expectRpcOk('Admin RT 001 menyetujui surat', setujuiSuratArt)
    record('Status surat menjadi menunggu_rw', setujuiSuratArt.data?.status === 'menunggu_rw', setujuiSuratArt.data?.status)
    expectRpcError(
      'Admin RW 02 ditolak memproses surat RW 01',
      await rpcCall(cRw2, 'aksi_surat', { p_id: suratAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )
    const setujuiSuratArw = await rpcCall<RpcTransition>(cRw1, 'aksi_surat', {
      p_id: suratAId,
      p_aksi: 'setujui',
      p_catatan: null,
    })
    expectRpcOk('Admin RW 01 menyetujui surat', setujuiSuratArw)
    record(
      'Status surat menjadi menunggu_pusat',
      setujuiSuratArw.data?.status === 'menunggu_pusat',
      setujuiSuratArw.data?.status,
    )
    const setujuiSuratApusat = await rpcCall<RpcTransition>(cPusat, 'aksi_surat', {
      p_id: suratAId,
      p_aksi: 'setujui',
      p_catatan: 'Disetujui untuk diterbitkan.',
    })
    expectRpcOk('Admin Pusat menyetujui surat', setujuiSuratApusat)
    record('Status surat A menjadi disetujui', setujuiSuratApusat.data?.status === 'disetujui', setujuiSuratApusat.data?.status)
    const suratAFinal = await service
      .from('surat_pengajuan')
      .select('status, nomor_surat, kode_verifikasi, tanggal_terbit')
      .eq('id', suratAId)
      .maybeSingle()
    const nomorSuratA = String(suratAFinal.data?.nomor_surat ?? '')
    const kodeVerifikasiA = String(suratAFinal.data?.kode_verifikasi ?? '')
    record(
      'Surat A terbit dengan nomor, kode verifikasi, dan tanggal WIB',
      !suratAFinal.error &&
        suratAFinal.data?.status === 'disetujui' &&
        /^DS-SM\/SKU\/[0-9]{4}\/0001$/.test(nomorSuratA) &&
        /^VRF-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/.test(
          kodeVerifikasiA,
        ) &&
        suratAFinal.data?.tanggal_terbit === wibDate(0),
      `nomor=${nomorSuratA} kode=${kodeVerifikasiA} tgl=${suratAFinal.data?.tanggal_terbit}`,
    )
    const auditSuratARes = await service
      .from('audit_log')
      .select('aksi')
      .eq('pengajuan_id', suratAId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
    const aksiSuratA = ((auditSuratARes.data ?? []) as { aksi: string }[]).map((row) => row.aksi)
    record(
      'Linimasa audit surat A konsisten',
      JSON.stringify(aksiSuratA) ===
        JSON.stringify(['diajukan', 'minta_revisi', 'revisi_dikirim', 'disetujui_rt', 'disetujui_rw', 'surat_terbit']),
      aksiSuratA.join(','),
    )

    const suratC = await rpcCall<RpcCreate>(cBudi, 'ajukan_surat', { p_jenis_kode: 'SKD', p_data: skdData })
    expectRpcOk('Warga 1 mengajukan surat SKD untuk uji batal', suratC)
    const suratCId = suratC.data?.id ?? ''
    if (suratCId) state.createdIds.surat.push(suratCId)
    expectRpcError(
      'Warga 2 ditolak membatalkan surat Warga 1',
      await rpcCall(cSiti, 'batalkan_pengajuan', { p_jenis: 'surat', p_id: suratCId }),
      'AKSES_DITOLAK',
    )
    const batalSuratC = await rpcCall<RpcTransition>(cBudi, 'batalkan_pengajuan', {
      p_jenis: 'surat',
      p_id: suratCId,
    })
    expectRpcOk('Warga 1 membatalkan surat', batalSuratC)
    record('Status surat C menjadi dibatalkan', batalSuratC.data?.status === 'dibatalkan', batalSuratC.data?.status)
    expectRpcError(
      'Admin RT ditolak memproses surat yang sudah dibatalkan',
      await rpcCall(cRt1, 'aksi_surat', { p_id: suratCId, p_aksi: 'setujui', p_catatan: null }),
      'TRANSISI_TIDAK_VALID',
    )

    const suratD = await rpcCall<RpcCreate>(cBudi, 'ajukan_surat', { p_jenis_kode: 'SKD', p_data: skdData })
    expectRpcOk('Warga 1 mengajukan surat SKD untuk uji tolak', suratD)
    const suratDId = suratD.data?.id ?? ''
    if (suratDId) state.createdIds.surat.push(suratDId)
    expectRpcError(
      'tolak surat tanpa catatan ditolak',
      await rpcCall(cRt1, 'aksi_surat', { p_id: suratDId, p_aksi: 'tolak', p_catatan: null }),
      'CATATAN_WAJIB',
    )
    const tolakSuratD = await rpcCall<RpcTransition>(cRt1, 'aksi_surat', {
      p_id: suratDId,
      p_aksi: 'tolak',
      p_catatan: 'Berkas tidak lengkap sehingga ditolak.',
    })
    expectRpcOk('Admin RT 001 menolak surat dengan catatan', tolakSuratD)
    record('Status surat D menjadi ditolak', tolakSuratD.data?.status === 'ditolak', tolakSuratD.data?.status)

    const skuDataSiti = { ...skuData1, nama_usaha: 'Usaha Uji Siti' }
    const suratB = await rpcCall<RpcCreate>(cSiti, 'ajukan_surat', { p_jenis_kode: 'SKU', p_data: skuDataSiti })
    expectRpcOk('Warga 2 mengajukan surat SKU via RPC', suratB)
    const suratBId = suratB.data?.id ?? ''
    const suratBKode = suratB.data?.kode_resi ?? ''
    if (suratBId) state.createdIds.surat.push(suratBId)
    expectRpcOk(
      'Admin RT 003 menyetujui surat Warga 2',
      await rpcCall(cRt3, 'aksi_surat', { p_id: suratBId, p_aksi: 'setujui', p_catatan: null }),
    )
    expectRpcOk(
      'Admin RW 02 menyetujui surat Warga 2',
      await rpcCall(cRw2, 'aksi_surat', { p_id: suratBId, p_aksi: 'setujui', p_catatan: null }),
    )
    const setujuiSuratBpusat = await rpcCall<RpcTransition>(cPusat, 'aksi_surat', {
      p_id: suratBId,
      p_aksi: 'setujui',
      p_catatan: 'Disetujui dan diterbitkan.',
    })
    expectRpcOk('Admin Pusat menyetujui surat B', setujuiSuratBpusat)
    const suratBFinal = await service
      .from('surat_pengajuan')
      .select('nomor_surat, kode_verifikasi')
      .eq('id', suratBId)
      .maybeSingle()
    const nomorSuratB = String(suratBFinal.data?.nomor_surat ?? '')
    const kodeVerifikasiB = String(suratBFinal.data?.kode_verifikasi ?? '')
    record(
      'Nomor surat unik dan berurutan per jenis',
      /^DS-SM\/SKU\/[0-9]{4}\/0002$/.test(nomorSuratB) && nomorSuratB !== nomorSuratA,
      `A=${nomorSuratA} B=${nomorSuratB}`,
    )
    record(
      'Kode verifikasi unik untuk tiap surat terbit',
      kodeVerifikasiB !== kodeVerifikasiA && kodeVerifikasiB.length > 0,
      `A=${kodeVerifikasiA} B=${kodeVerifikasiB}`,
    )
    record(
      'Kode resi surat unik dan berformat baku',
      suratBKode !== suratAKode &&
        /^LDS-SRT-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(suratBKode),
      `A=${suratAKode} B=${suratBKode}`,
    )

    const verifikasiA = await rpcCall<VerifikasiResult>(anonClient, 'verifikasi_surat', {
      p_kode: kodeVerifikasiA,
    })
    expectRpcOk('anon dapat memverifikasi surat terbit', verifikasiA)
    const verifikasiData = verifikasiA.data ?? { ditemukan: false }
    record(
      'verifikasi_surat mengembalikan proyeksi aman tanpa PII',
      verifikasiData.ditemukan === true &&
        verifikasiData.jenis_kode === 'SKU' &&
        verifikasiData.nomor_surat === nomorSuratA &&
        verifikasiData.tanggal_terbit === wibDate(0) &&
        verifikasiData.desa === 'Desa Sumbermakmur' &&
        verifikasiData.nama_disamarkan === 'B*** S******' &&
        !('nik' in verifikasiData) &&
        !('alamat' in verifikasiData) &&
        !JSON.stringify(verifikasiData).includes('Budi') &&
        !JSON.stringify(verifikasiData).includes('Santoso'),
      JSON.stringify(verifikasiData),
    )
    const verifikasiSalah = await rpcCall<VerifikasiResult>(anonClient, 'verifikasi_surat', {
      p_kode: 'VRF-AAAA-AAAA',
    })
    record(
      'verifikasi_surat kode salah mengembalikan ditemukan=false',
      !verifikasiSalah.error && verifikasiSalah.data?.ditemukan === false,
      verifikasiSalah.error?.message ?? JSON.stringify(verifikasiSalah.data),
    )
    const verifikasiLower = await rpcCall<VerifikasiResult>(anonClient, 'verifikasi_surat', {
      p_kode: `  ${kodeVerifikasiA.toLowerCase()}  `,
    })
    record(
      'verifikasi_surat menormalisasi spasi dan huruf kecil',
      !verifikasiLower.error && verifikasiLower.data?.ditemukan === true && verifikasiLower.data.nomor_surat === nomorSuratA,
      verifikasiLower.error?.message ?? JSON.stringify(verifikasiLower.data),
    )
    const weirdPublicInputs: { label: string; value: string | null }[] = [
      { label: 'string kosong', value: '' },
      { label: 'hanya spasi', value: '   ' },
      { label: 'null', value: null },
      { label: 'string sangat panjang', value: 'X'.repeat(500) },
      { label: 'pola injeksi SQL', value: "'; DROP TABLE surat_pengajuan; --" },
      { label: 'pola HTML/XSS', value: '<script>alert(1)</script>' },
    ]
    for (const input of weirdPublicInputs) {
      const res = await rpcCall<VerifikasiResult>(anonClient, 'verifikasi_surat', { p_kode: input.value })
      record(
        `verifikasi_surat input ${input.label} aman mengembalikan ditemukan=false`,
        !res.error && res.data?.ditemukan === false,
        res.error?.message ?? JSON.stringify(res.data),
      )
    }

    const pendingSuratInsert = await service
      .from('surat_pengajuan')
      .insert([
        {
          kode_resi: makeResi('SRT'),
          warga_id: budiId,
          jenis_surat_kode: 'SKD',
          status: 'menunggu_pusat',
          data: skdData,
          stage_entered_at: nowIso,
          submitted_at: nowIso,
        },
        {
          kode_resi: makeResi('SRT'),
          warga_id: sitiId,
          jenis_surat_kode: 'SKD',
          status: 'menunggu_pusat',
          data: skdData,
          stage_entered_at: nowIso,
          submitted_at: nowIso,
        },
      ])
      .select('id')
    const pendingSuratIds = ((pendingSuratInsert.data ?? []) as { id: string }[]).map((row) => row.id)
    for (const id of pendingSuratIds) state.createdIds.surat.push(id)
    if (pendingSuratInsert.error || pendingSuratIds.length !== 2) {
      record('persiapan fixture konkurensi surat', false, pendingSuratInsert.error?.message ?? 'jumlah tidak 2')
    } else {
      const [cs1, cs2] = await Promise.all([
        rpcCall<RpcTransition>(cPusat, 'aksi_surat', { p_id: pendingSuratIds[0], p_aksi: 'setujui', p_catatan: null }),
        rpcCall<RpcTransition>(cPusat, 'aksi_surat', { p_id: pendingSuratIds[1], p_aksi: 'setujui', p_catatan: null }),
      ])
      const bothOk = !cs1.error && !cs2.error && cs1.data?.status === 'disetujui' && cs2.data?.status === 'disetujui'
      record(
        'Dua approval Pusat bersamaan untuk surat SKD keduanya berhasil',
        bothOk,
        `cs1=${cs1.error?.message ?? cs1.data?.status} cs2=${cs2.error?.message ?? cs2.data?.status}`,
      )
      const concurrentSuratRows = await service
        .from('surat_pengajuan')
        .select('id, nomor_surat, kode_verifikasi')
        .in('id', pendingSuratIds)
      const rows = (concurrentSuratRows.data ?? []) as { id: string; nomor_surat: string | null; kode_verifikasi: string | null }[]
      const nomorSet = new Set(rows.map((r) => r.nomor_surat).filter(Boolean))
      const kodeSet = new Set(rows.map((r) => r.kode_verifikasi).filter(Boolean))
      const nomorValid = rows.every((r) => /^DS-SM\/SKD\/[0-9]{4}\/[0-9]{4}$/.test(String(r.nomor_surat ?? '')))
      record(
        'Dua approval Pusat bersamaan menghasilkan nomor surat dan kode verifikasi unik',
        rows.length === 2 && nomorSet.size === 2 && kodeSet.size === 2 && nomorValid,
        rows.map((r) => `${r.nomor_surat}:${r.kode_verifikasi}`).join(', '),
      )
    }

    const pengaduanPayloadA = {
      kategori: 'Infrastruktur',
      judul: 'Uji RPC pengaduan jalan',
      deskripsi: 'Deskripsi pengujian RPC pengaduan yang cukup panjang untuk validasi.',
      patokan_lokasi: 'RT 001 / RW 01',
      foto_path: `${budiId}/uji-rpc-pengaduan.jpg`,
    }
    const pengaduanA = await rpcCall<RpcCreate>(cBudi, 'ajukan_pengaduan', { p_data: pengaduanPayloadA })
    expectRpcOk('Warga 1 mengajukan pengaduan via RPC', pengaduanA)
    const pengaduanAId = pengaduanA.data?.id ?? ''
    const pengaduanAKode = pengaduanA.data?.kode_resi ?? ''
    if (pengaduanAId) state.createdIds.pengaduan.push(pengaduanAId)
    record(
      'Kode resi pengaduan berformat baku',
      /^LDS-ADU-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(pengaduanAKode),
      pengaduanAKode,
    )
    expectRpcError(
      'ajukan_pengaduan menolak foto_path di luar folder pemohon',
      await rpcCall(cBudi, 'ajukan_pengaduan', {
        p_data: { ...pengaduanPayloadA, foto_path: `${sitiId}/milik-orang-lain.jpg` },
      }),
      'INPUT_TIDAK_VALID',
    )
    expectRpcError(
      'ajukan_pengaduan menolak judul terlalu pendek',
      await rpcCall(cBudi, 'ajukan_pengaduan', { p_data: { ...pengaduanPayloadA, judul: 'abc' } }),
      'INPUT_TIDAK_VALID',
    )
    expectRpcError(
      'Admin RT 003 ditolak memproses pengaduan RT 001',
      await rpcCall(cRt3, 'aksi_pengaduan', {
        p_id: pengaduanAId,
        p_aksi: 'setujui',
        p_catatan: 'Catatan uji yang cukup panjang.',
      }),
      'AKSES_DITOLAK',
    )
    expectRpcError(
      'Admin RT ditolak menyetujui pengaduan tanpa catatan',
      await rpcCall(cRt1, 'aksi_pengaduan', { p_id: pengaduanAId, p_aksi: 'setujui', p_catatan: '' }),
      'CATATAN_WAJIB',
    )
    const prosesPengaduanA = await rpcCall<RpcTransition>(cRt1, 'aksi_pengaduan', {
      p_id: pengaduanAId,
      p_aksi: 'setujui',
      p_catatan: 'Laporan sudah dicek petugas RT.',
    })
    expectRpcOk('Admin RT 001 menyetujui pengaduan dengan tanggapan', prosesPengaduanA)
    record(
      'Status pengaduan menjadi menunggu_rw',
      prosesPengaduanA.data?.status === 'menunggu_rw',
      prosesPengaduanA.data?.status,
    )
    expectRpcOk(
      'Admin RW 01 menyetujui pengaduan dengan tanggapan',
      await rpcCall(cRw1, 'aksi_pengaduan', {
        p_id: pengaduanAId,
        p_aksi: 'setujui',
        p_catatan: 'Diteruskan ke Admin Pusat untuk tindak lanjut.',
      }),
    )
    const selesaiPengaduanA = await rpcCall<RpcTransition>(cPusat, 'aksi_pengaduan', {
      p_id: pengaduanAId,
      p_aksi: 'setujui',
      p_catatan: 'Perbaikan sudah dijadwalkan oleh petugas desa.',
    })
    expectRpcOk('Admin Pusat menyelesaikan pengaduan', selesaiPengaduanA)
    record(
      'Status pengaduan menjadi selesai',
      selesaiPengaduanA.data?.status === 'selesai',
      selesaiPengaduanA.data?.status,
    )
    const auditPengaduanARes = await service
      .from('audit_log')
      .select('aksi')
      .eq('pengajuan_id', pengaduanAId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
    const aksiPengaduanA = ((auditPengaduanARes.data ?? []) as { aksi: string }[]).map((row) => row.aksi)
    record(
      'Linimasa audit pengaduan konsisten',
      JSON.stringify(aksiPengaduanA) ===
        JSON.stringify(['diajukan', 'disetujui_rt', 'disetujui_rw', 'disetujui_pusat']),
      aksiPengaduanA.join(','),
    )

    const pengaduanPayloadB = {
      ...pengaduanPayloadA,
      judul: 'Uji RPC pengaduan revisi',
      foto_path: `${budiId}/uji-rpc-preserve.jpg`,
    }
    const pengaduanB = await rpcCall<RpcCreate>(cBudi, 'ajukan_pengaduan', { p_data: pengaduanPayloadB })
    expectRpcOk('Warga 1 mengajukan pengaduan kedua untuk uji revisi', pengaduanB)
    const pengaduanBId = pengaduanB.data?.id ?? ''
    if (pengaduanBId) state.createdIds.pengaduan.push(pengaduanBId)
    expectRpcOk(
      'Admin RT 001 meminta revisi pengaduan',
      await rpcCall(cRt1, 'aksi_pengaduan', {
        p_id: pengaduanBId,
        p_aksi: 'minta_revisi',
        p_catatan: 'Mohon perjelas lokasi kejadian.',
      }),
    )
    const revisiPengaduanB = await rpcCall<RpcTransition>(cBudi, 'kirim_revisi', {
      p_jenis: 'pengaduan',
      p_id: pengaduanBId,
      p_data: {
        kategori: pengaduanPayloadB.kategori,
        judul: 'Uji RPC pengaduan revisi diperbaiki',
        deskripsi: pengaduanPayloadB.deskripsi,
        patokan_lokasi: 'RT 001 / RW 01',
      },
    })
    expectRpcOk('Warga 1 mengirim revisi pengaduan tanpa foto_path', revisiPengaduanB)
    const pengaduanBRow = await service
      .from('pengaduan')
      .select('status, foto_path')
      .eq('id', pengaduanBId)
      .maybeSingle()
    record(
      'Revisi pengaduan mempertahankan foto_path lama',
      !pengaduanBRow.error &&
        pengaduanBRow.data?.status === 'menunggu_rt' &&
        pengaduanBRow.data?.foto_path === pengaduanPayloadB.foto_path,
      pengaduanBRow.error?.message ?? String(pengaduanBRow.data?.foto_path),
    )

    const bansosData = {
      alasan: 'Kepala keluarga dengan penghasilan harian tidak tetap untuk pengujian RPC.',
      penghasilan: 1000000,
      tanggungan: 2,
      kondisi_khusus: 'Tidak ada',
    }
    const closedProgramCreate = await rpcCall<RpcId>(cPusat, 'kelola_program_bansos', {
      p_mode: 'buat',
      p_id: null,
      p_data: { ...programPayload, nama: 'Program Uji RPC Tutup', kuota: 1 },
    })
    expectRpcOk('Admin Pusat membuat program uji tertutup', closedProgramCreate)
    const programTutupId = closedProgramCreate.data?.id ?? ''
    if (programTutupId) state.createdProgramIds.push(programTutupId)
    expectRpcError(
      'daftar_bansos ditolak saat program tertutup',
      await rpcCall(cBudi, 'daftar_bansos', { p_program_id: programTutupId, p_data: bansosData }),
      'PENDAFTARAN_DITUTUP',
    )

    const regA = await rpcCall<RpcCreate>(cBudi, 'daftar_bansos', {
      p_program_id: program1Id,
      p_data: bansosData,
    })
    expectRpcOk('Warga 1 mendaftar program bansos terbuka via RPC', regA)
    const regAId = regA.data?.id ?? ''
    const regAKode = regA.data?.kode_resi ?? ''
    if (regAId) state.createdIds.bansos.push(regAId)
    record(
      'Kode resi bansos berformat baku',
      /^LDS-BNS-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(regAKode),
      regAKode,
    )
    expectRpcError(
      'Warga 1 ditolak mendaftar ganda pada program yang sama',
      await rpcCall(cBudi, 'daftar_bansos', { p_program_id: program1Id, p_data: bansosData }),
      'SUDAH_MENDAFTAR',
    )
    expectRpcError(
      'daftar_bansos menolak alasan terlalu pendek',
      await rpcCall(cBudi, 'daftar_bansos', {
        p_program_id: program2Id,
        p_data: { ...bansosData, alasan: 'terlalu singkat' },
      }),
      'INPUT_TIDAK_VALID',
    )
    expectRpcError(
      'Program dengan pendaftaran terkunci untuk diubah',
      await rpcCall(cPusat, 'kelola_program_bansos', { p_mode: 'ubah', p_id: program1Id, p_data: programPayload }),
      'PROGRAM_TERKUNCI',
    )
    expectRpcError(
      'Admin RT 003 ditolak memproses pendaftaran bansos RT 001',
      await rpcCall(cRt3, 'aksi_bansos', { p_id: regAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )
    const regArt = await rpcCall<RpcTransition>(cRt1, 'aksi_bansos', {
      p_id: regAId,
      p_aksi: 'setujui',
      p_catatan: null,
    })
    expectRpcOk('Admin RT 001 menyetujui pendaftaran bansos', regArt)
    record('Status bansos menjadi menunggu_rw', regArt.data?.status === 'menunggu_rw', regArt.data?.status)
    expectRpcOk(
      'Admin RW 01 menyetujui pendaftaran bansos',
      await rpcCall(cRw1, 'aksi_bansos', { p_id: regAId, p_aksi: 'setujui', p_catatan: null }),
    )
    const regApusat = await rpcCall<RpcTransition>(cPusat, 'aksi_bansos', {
      p_id: regAId,
      p_aksi: 'setujui',
      p_catatan: null,
    })
    expectRpcOk('Admin Pusat menyetujui pendaftaran bansos', regApusat)
    record('Status bansos menjadi disetujui', regApusat.data?.status === 'disetujui', regApusat.data?.status)
    expectRpcError(
      'catat_penyaluran menolak tanggal di masa depan',
      await rpcCall(cPusat, 'catat_penyaluran_bansos', {
        p_id: regAId,
        p_tanggal: wibDate(1),
        p_catatan: 'Tanggal uji.',
      }),
      'TANGGAL_TIDAK_VALID',
    )
    expectRpcError(
      'Admin RT ditolak mencatat penyaluran bansos',
      await rpcCall(cRt1, 'catat_penyaluran_bansos', {
        p_id: regAId,
        p_tanggal: wibDate(0),
        p_catatan: null,
      }),
      'AKSES_DITOLAK',
    )
    const salurA = await rpcCall<RpcTransition>(cPusat, 'catat_penyaluran_bansos', {
      p_id: regAId,
      p_tanggal: wibDate(0),
      p_catatan: 'Penyaluran paket sembako dicatat.',
    })
    expectRpcOk('Admin Pusat mencatat penyaluran bansos', salurA)
    record('Status bansos menjadi tersalurkan', salurA.data?.status === 'tersalurkan', salurA.data?.status)
    const regARow = await service
      .from('bansos_pendaftaran')
      .select('status, tanggal_penyaluran, catatan_penyaluran')
      .eq('id', regAId)
      .maybeSingle()
    record(
      'Tanggal dan catatan penyaluran tersimpan',
      !regARow.error &&
        regARow.data?.tanggal_penyaluran === wibDate(0) &&
        regARow.data?.catatan_penyaluran === 'Penyaluran paket sembako dicatat.',
      regARow.error?.message,
    )
    expectRpcError(
      'catat_penyaluran ditolak untuk status tersalurkan',
      await rpcCall(cPusat, 'catat_penyaluran_bansos', {
        p_id: regAId,
        p_tanggal: wibDate(0),
        p_catatan: null,
      }),
      'TRANSISI_TIDAK_VALID',
    )

    const regB1 = await rpcCall<RpcCreate>(cBudi, 'daftar_bansos', { p_program_id: program2Id, p_data: bansosData })
    expectRpcOk('Warga 1 mendaftar program uji kuota', regB1)
    const regB1Id = regB1.data?.id ?? ''
    if (regB1Id) state.createdIds.bansos.push(regB1Id)
    const regB2 = await rpcCall<RpcCreate>(cSiti, 'daftar_bansos', { p_program_id: program2Id, p_data: bansosData })
    expectRpcOk('Warga 2 mendaftar program uji kuota', regB2)
    const regB2Id = regB2.data?.id ?? ''
    if (regB2Id) state.createdIds.bansos.push(regB2Id)
    expectRpcOk(
      'Admin RT 001 menyetujui pendaftaran kuota warga 1',
      await rpcCall(cRt1, 'aksi_bansos', { p_id: regB1Id, p_aksi: 'setujui', p_catatan: null }),
    )
    expectRpcOk(
      'Admin RW 01 menyetujui pendaftaran kuota warga 1',
      await rpcCall(cRw1, 'aksi_bansos', { p_id: regB1Id, p_aksi: 'setujui', p_catatan: null }),
    )
    expectRpcOk(
      'Admin Pusat menyetujui pendaftaran kuota warga 1',
      await rpcCall(cPusat, 'aksi_bansos', { p_id: regB1Id, p_aksi: 'setujui', p_catatan: null }),
    )
    expectRpcOk(
      'Admin RT 003 menyetujui pendaftaran kuota warga 2',
      await rpcCall(cRt3, 'aksi_bansos', { p_id: regB2Id, p_aksi: 'setujui', p_catatan: null }),
    )
    expectRpcOk(
      'Admin RW 02 menyetujui pendaftaran kuota warga 2',
      await rpcCall(cRw2, 'aksi_bansos', { p_id: regB2Id, p_aksi: 'setujui', p_catatan: null }),
    )
    expectRpcError(
      'Admin Pusat ditolak saat kuota program penuh',
      await rpcCall(cPusat, 'aksi_bansos', { p_id: regB2Id, p_aksi: 'setujui', p_catatan: null }),
      'KUOTA_PENUH',
    )
    const regB2Row = await service.from('bansos_pendaftaran').select('status').eq('id', regB2Id).maybeSingle()
    record(
      'Pendaftaran yang ditolak kuota tetap menunggu_pusat',
      regB2Row.data?.status === 'menunggu_pusat',
      String(regB2Row.data?.status),
    )

    const nowInsert = new Date().toISOString()
    const pendingBansos = await service
      .from('bansos_pendaftaran')
      .insert([
        {
          kode_resi: makeResi('BNS'),
          program_id: program3Id,
          warga_id: budiId,
          alasan: 'Pendaftaran sementara untuk uji konkurensi kuota bansos.',
          penghasilan: 1000000,
          tanggungan: 1,
          status: 'menunggu_pusat',
          stage_entered_at: nowInsert,
          submitted_at: nowInsert,
        },
        {
          kode_resi: makeResi('BNS'),
          program_id: program3Id,
          warga_id: sitiId,
          alasan: 'Pendaftaran sementara untuk uji konkurensi kuota bansos.',
          penghasilan: 1000000,
          tanggungan: 1,
          status: 'menunggu_pusat',
          stage_entered_at: nowInsert,
          submitted_at: nowInsert,
        },
      ])
      .select('id')
    const pendingBansosIds = ((pendingBansos.data ?? []) as { id: string }[]).map((row) => row.id)
    for (const id of pendingBansosIds) state.createdIds.bansos.push(id)
    if (pendingBansos.error || pendingBansosIds.length !== 2) {
      record('persiapan fixture konkurensi bansos', false, pendingBansos.error?.message ?? 'jumlah tidak 2')
    } else {
      const [cb1, cb2] = await Promise.all([
        rpcCall<RpcTransition>(cPusat, 'aksi_bansos', {
          p_id: pendingBansosIds[0],
          p_aksi: 'setujui',
          p_catatan: null,
        }),
        rpcCall<RpcTransition>(cPusat, 'aksi_bansos', {
          p_id: pendingBansosIds[1],
          p_aksi: 'setujui',
          p_catatan: null,
        }),
      ])
      const successCount = [cb1, cb2].filter((res) => !res.error && res.data?.status === 'disetujui').length
      const quotaErrors = [cb1, cb2].filter((res) => Boolean(res.error?.message.includes('KUOTA_PENUH|'))).length
      record(
        'Dua approval Pusat bersamaan tidak melampaui kuota bansos',
        successCount === 1 && quotaErrors === 1,
        `sukses=${successCount} kuota=${quotaErrors}`,
      )
      const program3Rows = await service
        .from('bansos_pendaftaran')
        .select('status')
        .eq('program_id', program3Id)
      const used = ((program3Rows.data ?? []) as { status: string }[]).filter((row) =>
        ['disetujui', 'tersalurkan'].includes(row.status),
      ).length
      record('Penerima program uji tidak melebihi kuota', used <= 1, `terpakai=${used}`)
    }

    const ketersediaanAwal = await rpcCall<KetersediaanData>(cBudi, 'ketersediaan_aset', {
      p_aset_id: asetTestId,
      p_tanggal_mulai: wibDate(10),
      p_tanggal_selesai: wibDate(11),
    })
    expectRpcOk('Warga dapat memanggil ketersediaan_aset', ketersediaanAwal)
    record(
      'ketersediaan_aset awal sesuai stok total',
      ketersediaanAwal.data?.stok_total === 2 &&
        ketersediaanAwal.data?.terpakai === 0 &&
        ketersediaanAwal.data?.tersedia === 2 &&
        ketersediaanAwal.data?.aktif === true,
      JSON.stringify(ketersediaanAwal.data),
    )
    expectRpcError(
      'ketersediaan_aset menolak tanggal selesai sebelum mulai',
      await rpcCall(cBudi, 'ketersediaan_aset', {
        p_aset_id: asetTestId,
        p_tanggal_mulai: wibDate(11),
        p_tanggal_selesai: wibDate(10),
      }),
      'TANGGAL_TIDAK_VALID',
    )
    expectRpcError(
      'ketersediaan_aset aset tidak ditemukan',
      await rpcCall(cBudi, 'ketersediaan_aset', {
        p_aset_id: '00000000-0000-4000-8000-000000000000',
        p_tanggal_mulai: wibDate(10),
        p_tanggal_selesai: wibDate(11),
      }),
      'DATA_TIDAK_DITEMUKAN',
    )

    const peminjamanDataA = {
      jumlah: 1,
      tanggal_mulai: wibDate(10),
      tanggal_selesai: wibDate(11),
      keperluan: 'Keperluan pengujian RPC peminjaman aset desa.',
    }
    const pinjamA = await rpcCall<RpcCreate>(cBudi, 'ajukan_peminjaman', {
      p_aset_id: asetTestId,
      p_data: peminjamanDataA,
    })
    expectRpcOk('Warga 1 mengajukan peminjaman aset via RPC', pinjamA)
    const pinjamAId = pinjamA.data?.id ?? ''
    const pinjamAKode = pinjamA.data?.kode_resi ?? ''
    if (pinjamAId) state.createdIds.aset.push(pinjamAId)
    record(
      'Kode resi aset berformat baku',
      /^LDS-ASET-[0-9]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(pinjamAKode),
      pinjamAKode,
    )
    expectRpcError(
      'ajukan_peminjaman menolak jumlah melebihi stok',
      await rpcCall(cBudi, 'ajukan_peminjaman', {
        p_aset_id: asetTestId,
        p_data: { ...peminjamanDataA, jumlah: 3 },
      }),
      'INPUT_TIDAK_VALID',
    )
    expectRpcError(
      'ajukan_peminjaman menolak tanggal mulai di masa lalu',
      await rpcCall(cBudi, 'ajukan_peminjaman', {
        p_aset_id: asetTestId,
        p_data: { ...peminjamanDataA, tanggal_mulai: wibDate(-1), tanggal_selesai: wibDate(1) },
      }),
      'TANGGAL_TIDAK_VALID',
    )
    expectRpcError(
      'ajukan_peminjaman menolak rentang tanggal terbalik',
      await rpcCall(cBudi, 'ajukan_peminjaman', {
        p_aset_id: asetTestId,
        p_data: { ...peminjamanDataA, tanggal_mulai: wibDate(10), tanggal_selesai: wibDate(9) },
      }),
      'TANGGAL_TIDAK_VALID',
    )
    expectRpcError(
      'ajukan_peminjaman aset tidak ditemukan',
      await rpcCall(cBudi, 'ajukan_peminjaman', {
        p_aset_id: '00000000-0000-4000-8000-000000000000',
        p_data: peminjamanDataA,
      }),
      'DATA_TIDAK_DITEMUKAN',
    )
    const inactiveAset = (await service.from('aset').select('id').eq('aktif', false).limit(1)).data?.[0]
    if (inactiveAset) {
      expectRpcError(
        'ajukan_peminjaman menolak aset nonaktif',
        await rpcCall(cBudi, 'ajukan_peminjaman', {
          p_aset_id: String(inactiveAset.id),
          p_data: peminjamanDataA,
        }),
        'INPUT_TIDAK_VALID',
      )
    }

    expectRpcError(
      'Admin RT 003 ditolak memproses peminjaman RT 001',
      await rpcCall(cRt3, 'aksi_peminjaman', { p_id: pinjamAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )
    const pinjamArt = await rpcCall<RpcTransition>(cRt1, 'aksi_peminjaman', {
      p_id: pinjamAId,
      p_aksi: 'setujui',
      p_catatan: null,
    })
    expectRpcOk('Admin RT 001 menyetujui peminjaman aset', pinjamArt)
    record('Status peminjaman menjadi menunggu_rw', pinjamArt.data?.status === 'menunggu_rw', pinjamArt.data?.status)
    expectRpcError(
      'Admin RW 02 ditolak memproses peminjaman RW 01',
      await rpcCall(cRw2, 'aksi_peminjaman', { p_id: pinjamAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )
    expectRpcOk(
      'Admin RW 01 menyetujui peminjaman aset',
      await rpcCall(cRw1, 'aksi_peminjaman', { p_id: pinjamAId, p_aksi: 'setujui', p_catatan: null }),
    )
    const pinjamApusat = await rpcCall<RpcTransition>(cPusat, 'aksi_peminjaman', {
      p_id: pinjamAId,
      p_aksi: 'setujui',
      p_catatan: null,
    })
    expectRpcOk('Admin Pusat menyetujui peminjaman aset', pinjamApusat)
    record('Status peminjaman menjadi disetujui', pinjamApusat.data?.status === 'disetujui', pinjamApusat.data?.status)
    const ketersediaanSetelahSetuju = await rpcCall<KetersediaanData>(cBudi, 'ketersediaan_aset', {
      p_aset_id: asetTestId,
      p_tanggal_mulai: wibDate(10),
      p_tanggal_selesai: wibDate(11),
    })
    record(
      'ketersediaan_aset berkurang setelah peminjaman disetujui',
      ketersediaanSetelahSetuju.data?.terpakai === 1 && ketersediaanSetelahSetuju.data?.tersedia === 1,
      JSON.stringify(ketersediaanSetelahSetuju.data),
    )
    expectRpcError(
      'Admin RT ditolak menandai aset dipinjam',
      await rpcCall(cRt1, 'tandai_dipinjam', { p_id: pinjamAId }),
      'AKSES_DITOLAK',
    )
    const dipinjamA = await rpcCall<RpcTransition>(cPusat, 'tandai_dipinjam', { p_id: pinjamAId })
    expectRpcOk('Admin Pusat menandai peminjaman dipinjam', dipinjamA)
    record('Status peminjaman menjadi dipinjam', dipinjamA.data?.status === 'dipinjam', dipinjamA.data?.status)
    const pinjamADipinjamRow = await service
      .from('peminjaman_aset')
      .select('tanggal_ambil, tanggal_kembali')
      .eq('id', pinjamAId)
      .maybeSingle()
    record(
      'tanggal_ambil diisi hari ini WIB',
      pinjamADipinjamRow.data?.tanggal_ambil === wibDate(0) && pinjamADipinjamRow.data?.tanggal_kembali === null,
      pinjamADipinjamRow.error?.message ?? String(pinjamADipinjamRow.data?.tanggal_ambil),
    )
    expectRpcError(
      'tandai_dikembalikan tanpa catatan ditolak',
      await rpcCall(cPusat, 'tandai_dikembalikan', { p_id: pinjamAId, p_catatan: '' }),
      'CATATAN_WAJIB',
    )
    expectRpcError(
      'tandai_dikembalikan catatan terlalu pendek ditolak',
      await rpcCall(cPusat, 'tandai_dikembalikan', { p_id: pinjamAId, p_catatan: 'oke' }),
      'CATATAN_WAJIB',
    )
    const dikembalikanA = await rpcCall<RpcTransition>(cPusat, 'tandai_dikembalikan', {
      p_id: pinjamAId,
      p_catatan: 'Kondisi aset baik dan lengkap.',
    })
    expectRpcOk('Admin Pusat menandai aset dikembalikan', dikembalikanA)
    record(
      'Status peminjaman menjadi dikembalikan',
      dikembalikanA.data?.status === 'dikembalikan',
      dikembalikanA.data?.status,
    )
    const pinjamAKembaliRow = await service
      .from('peminjaman_aset')
      .select('tanggal_kembali, catatan_kondisi_kembali')
      .eq('id', pinjamAId)
      .maybeSingle()
    record(
      'Tanggal dan catatan kondisi pengembalian tersimpan',
      pinjamAKembaliRow.data?.tanggal_kembali === wibDate(0) &&
        pinjamAKembaliRow.data?.catatan_kondisi_kembali === 'Kondisi aset baik dan lengkap.',
      pinjamAKembaliRow.error?.message,
    )
    const ketersediaanSetelahKembali = await rpcCall<KetersediaanData>(cBudi, 'ketersediaan_aset', {
      p_aset_id: asetTestId,
      p_tanggal_mulai: wibDate(10),
      p_tanggal_selesai: wibDate(11),
    })
    record(
      'Aset dikembalikan tidak lagi mengunci stok',
      ketersediaanSetelahKembali.data?.terpakai === 0 && ketersediaanSetelahKembali.data?.tersedia === 2,
      JSON.stringify(ketersediaanSetelahKembali.data),
    )
    expectRpcError(
      'tandai_dipinjam ditolak untuk status dikembalikan',
      await rpcCall(cPusat, 'tandai_dipinjam', { p_id: pinjamAId }),
      'TRANSISI_TIDAK_VALID',
    )

    const pendingPeminjamanInsert = await service
      .from('peminjaman_aset')
      .insert([
        {
          kode_resi: makeResi('ASET'),
          aset_id: asetStok1Id,
          warga_id: budiId,
          jumlah: 1,
          tanggal_mulai: wibDate(15),
          tanggal_selesai: wibDate(16),
          keperluan: 'Peminjaman sementara untuk uji konkurensi stok aset.',
          status: 'menunggu_pusat',
          stage_entered_at: nowInsert,
          submitted_at: nowInsert,
        },
        {
          kode_resi: makeResi('ASET'),
          aset_id: asetStok1Id,
          warga_id: sitiId,
          jumlah: 1,
          tanggal_mulai: wibDate(15),
          tanggal_selesai: wibDate(16),
          keperluan: 'Peminjaman sementara untuk uji konkurensi stok aset.',
          status: 'menunggu_pusat',
          stage_entered_at: nowInsert,
          submitted_at: nowInsert,
        },
      ])
      .select('id')
    const pendingPeminjamanIds = ((pendingPeminjamanInsert.data ?? []) as { id: string }[]).map((row) => row.id)
    for (const id of pendingPeminjamanIds) state.createdIds.aset.push(id)
    if (pendingPeminjamanInsert.error || pendingPeminjamanIds.length !== 2) {
      record('persiapan fixture konkurensi aset', false, pendingPeminjamanInsert.error?.message ?? 'jumlah tidak 2')
    } else {
      const [cp1, cp2] = await Promise.all([
        rpcCall<RpcTransition>(cPusat, 'aksi_peminjaman', {
          p_id: pendingPeminjamanIds[0],
          p_aksi: 'setujui',
          p_catatan: null,
        }),
        rpcCall<RpcTransition>(cPusat, 'aksi_peminjaman', {
          p_id: pendingPeminjamanIds[1],
          p_aksi: 'setujui',
          p_catatan: null,
        }),
      ])
      const successCount = [cp1, cp2].filter((res) => !res.error && res.data?.status === 'disetujui').length
      const stockErrors = [cp1, cp2].filter((res) => Boolean(res.error?.message.includes('STOK_TIDAK_CUKUP|'))).length
      record(
        'Dua approval Pusat bersamaan tidak melampaui stok aset',
        successCount === 1 && stockErrors === 1,
        `sukses=${successCount} stok=${stockErrors}`,
      )
      const allStok1 = await service
        .from('peminjaman_aset')
        .select('jumlah, status, tanggal_mulai, tanggal_selesai')
        .eq('aset_id', asetStok1Id)
      const overlapUsed = ((allStok1.data ?? []) as { jumlah: number; status: string; tanggal_mulai: string; tanggal_selesai: string }[])
        .filter((row) => ['disetujui', 'dipinjam'].includes(row.status) && row.tanggal_mulai <= wibDate(16) && row.tanggal_selesai >= wibDate(15))
        .reduce((sum, row) => sum + row.jumlah, 0)
      record('Total alokasi aset uji tidak melebihi stok', overlapUsed <= 1, `terpakai=${overlapUsed}`)
      expectRpcError(
        'ajukan_peminjaman ditolak saat stok rentang tanggal penuh',
        await rpcCall(cBudi, 'ajukan_peminjaman', {
          p_aset_id: asetStok1Id,
          p_data: {
            jumlah: 1,
            tanggal_mulai: wibDate(15),
            tanggal_selesai: wibDate(16),
            keperluan: 'Percobaan peminjaman saat stok penuh pada rentang tanggal.',
          },
        }),
        'STOK_TIDAK_CUKUP',
      )
    }

    const lacakTargets = [
      { nama: 'surat', kode: suratAKode, jenis: 'surat', status: 'disetujui' },
      { nama: 'pengaduan', kode: pengaduanAKode, jenis: 'pengaduan', status: 'selesai' },
      { nama: 'bansos', kode: regAKode, jenis: 'bansos', status: 'tersalurkan' },
      { nama: 'aset', kode: pinjamAKode, jenis: 'aset', status: 'dikembalikan' },
    ]
    const lacakResults: LacakResult[] = []
    for (const target of lacakTargets) {
      const res = await rpcCall<LacakResult>(anonClient, 'lacak_pengajuan', { p_kode: target.kode })
      const data = res.data
      const ok =
        !res.error &&
        data?.ditemukan === true &&
        data.jenis_layanan === target.jenis &&
        data.kode_resi === target.kode &&
        data.status === target.status &&
        Array.isArray(data.linimasa) &&
        data.linimasa.length > 0
      record(
        `lacak_pengajuan anon ${target.nama} mengembalikan status & linimasa`,
        Boolean(ok),
        res.error?.message ?? JSON.stringify(data),
      )
      const linimasa = Array.isArray(data?.linimasa) ? data.linimasa : []
      const safe = linimasa.every((item) => Object.keys(item).sort().join(',') === 'aksi,tahap,waktu')
      record(`lacak_pengajuan ${target.nama} tanpa pelaku/catatan`, linimasa.length > 0 && safe)
      if (data?.ditemukan) lacakResults.push(data)
    }
    const lacakSalah = await rpcCall<LacakResult>(anonClient, 'lacak_pengajuan', {
      p_kode: 'LDS-SRT-0000-ZZZZZZ',
    })
    record(
      'lacak_pengajuan kode acak mengembalikan ditemukan=false',
      !lacakSalah.error && lacakSalah.data?.ditemukan === false,
      lacakSalah.error?.message ?? JSON.stringify(lacakSalah.data),
    )
    const lacakLower = await rpcCall<LacakResult>(anonClient, 'lacak_pengajuan', {
      p_kode: `  ${suratAKode.toLowerCase()}  `,
    })
    record(
      'lacak_pengajuan menormalisasi spasi dan huruf kecil',
      !lacakLower.error && lacakLower.data?.ditemukan === true && lacakLower.data.kode_resi === suratAKode,
      lacakLower.error?.message ?? JSON.stringify(lacakLower.data),
    )
    for (const input of weirdPublicInputs) {
      const res = await rpcCall<LacakResult>(anonClient, 'lacak_pengajuan', { p_kode: input.value })
      record(
        `lacak_pengajuan input ${input.label} aman mengembalikan ditemukan=false`,
        !res.error && res.data?.ditemukan === false,
        res.error?.message ?? JSON.stringify(res.data),
      )
    }

    const programPublikAfter = await rpcCall<ProgramPublikItem[]>(anonClient, 'program_bansos_publik', {})
    const programPublikMap = new Map((programPublikAfter.data ?? []).map((item) => [item.id, item]))
    record(
      'program_bansos_publik menghitung terisi dan sisa dengan benar',
      programPublikMap.get(program1Id)?.terisi === 1 &&
        programPublikMap.get(program1Id)?.sisa === 1 &&
        programPublikMap.get(program2Id)?.terisi === 1 &&
        programPublikMap.get(program2Id)?.sisa === 0 &&
        programPublikMap.get(program3Id)?.terisi === 1 &&
        programPublikMap.get(program3Id)?.sisa === 0,
      programPublikAfter.error?.message ?? JSON.stringify(programPublikMap.get(program1Id)),
    )

    const fresh = await fetchFresh()
    const unified = buildUnified(fresh)
    const moduleKeys = ['surat', 'pengaduan', 'bansos', 'aset'] as const
    const near = (a: number | null | undefined, b: number | null) => {
      if (a === null || a === undefined || b === null) return a === null || a === undefined ? b === null : false
      return Math.abs(a - b) < 0.02
    }

    const perModulExpected: Record<string, { total: number; final_sukses: number }> = {}
    const decisionHours: number[] = []
    let totalExpected = 0
    let finalExpected = 0
    let ditolakExpected = 0
    const detailExpected: Record<string, { total: number; menunggu_pusat: number; terlambat: number; selesai: number }> = {}
    for (const jenis of moduleKeys) {
      const rows = unified.filter((row) => row.jenis === jenis)
      const total = rows.length
      const final = rows.filter((row) => row.success).length
      const ditolak = rows.filter((row) => row.ditolak).length
      perModulExpected[jenis] = { total, final_sukses: final }
      detailExpected[jenis] = {
        total,
        menunggu_pusat: rows.filter((row) => row.status === 'menunggu_pusat').length,
        terlambat: rows.filter((row) => {
          const pct = slaPersen(row.status, row.stage_entered_at)
          return pct !== null && pct > 100
        }).length,
        selesai: final,
      }
      totalExpected += total
      finalExpected += final
      ditolakExpected += ditolak
      for (const row of rows) {
        if ((row.success || row.ditolak) && row.decision_at !== null) {
          decisionHours.push((row.decision_at - new Date(row.submitted_at).getTime()) / 3_600_000)
        }
      }
    }
    const rataExpected =
      decisionHours.length > 0 ? round2(decisionHours.reduce((sum, value) => sum + value, 0) / decisionHours.length) : null
    const approvalExpected =
      finalExpected + ditolakExpected > 0
        ? round2((finalExpected * 100) / (finalExpected + ditolakExpected))
        : null

    const statPublikRes = await rpcCall<StatistikPublikData>(anonClient, 'statistik_publik', {})
    expectRpcOk('anon dapat memanggil statistik_publik', statPublikRes)
    const statPublik = statPublikRes.data
    record(
      'statistik_publik total & final sukses per modul cocok dengan hitungan langsung',
      Boolean(
        statPublik &&
          moduleKeys.every(
            (jenis) =>
              statPublik.per_modul[jenis]?.total === perModulExpected[jenis].total &&
              statPublik.per_modul[jenis]?.final_sukses === perModulExpected[jenis].final_sukses,
          ),
      ),
      statPublik ? JSON.stringify(statPublik.per_modul) : '',
    )
    record(
      'statistik_publik total keseluruhan cocok',
      statPublik?.total === totalExpected,
      `rpc=${statPublik?.total} expected=${totalExpected}`,
    )
    record(
      'statistik_publik rata_rata_jam cocok',
      near(statPublik?.rata_rata_jam, rataExpected),
      `rpc=${statPublik?.rata_rata_jam} expected=${rataExpected}`,
    )
    record(
      'statistik_publik tingkat_persetujuan cocok',
      near(statPublik?.tingkat_persetujuan, approvalExpected),
      `rpc=${statPublik?.tingkat_persetujuan} expected=${approvalExpected}`,
    )
    const kategoriOrder = [
      'Infrastruktur',
      'Kebersihan & Lingkungan',
      'Pelayanan Publik',
      'Keamanan & Ketertiban',
      'Sosial & Kesejahteraan',
      'Lainnya',
    ]
    const kategoriExpected = kategoriOrder.map((kategori) => ({
      kategori,
      total: fresh.pengaduan.filter((row) => row.kategori === kategori).length,
      selesai: fresh.pengaduan.filter((row) => row.kategori === kategori && row.status === 'selesai').length,
    }))
    const kategoriRpc = statPublik?.pengaduan_per_kategori ?? []
    record(
      'statistik_publik pengaduan per kategori cocok',
      kategoriRpc.length === kategoriExpected.length &&
        kategoriExpected.every((expected, index) => {
          const actual = kategoriRpc[index]
          return actual?.kategori === expected.kategori && actual.total === expected.total && actual.selesai === expected.selesai
        }),
      JSON.stringify(kategoriRpc),
    )

    const dasborRes = await rpcCall<StatistikDasborData>(cPusat, 'statistik_dasbor', {})
    expectRpcOk('Admin Pusat dapat memanggil statistik_dasbor', dasborRes)
    const dasbor = dasborRes.data
    record(
      'statistik_dasbor KPI per modul cocok',
      Boolean(
        dasbor &&
          moduleKeys.every((jenis) => {
            const actual = dasbor.kpi.per_modul[jenis]
            const expected = detailExpected[jenis]
            return (
              actual &&
              actual.total === expected.total &&
              actual.menunggu_pusat === expected.menunggu_pusat &&
              actual.terlambat === expected.terlambat &&
              actual.selesai === expected.selesai
            )
          }),
      ),
      dasbor ? JSON.stringify(dasbor.kpi.per_modul) : '',
    )
    const menungguPusatExpected = unified.filter((row) => row.status === 'menunggu_pusat').length
    const terlambatAktifExpected = unified.filter((row) => {
      const pct = slaPersen(row.status, row.stage_entered_at)
      return pct !== null && pct > 100
    }).length
    record(
      'statistik_dasbor KPI total/menunggu_pusat/terlambat_aktif/selesai cocok',
      Boolean(
        dasbor &&
          dasbor.kpi.total === totalExpected &&
          dasbor.kpi.menunggu_pusat === menungguPusatExpected &&
          dasbor.kpi.terlambat_aktif === terlambatAktifExpected &&
          dasbor.kpi.selesai === finalExpected,
      ),
      dasbor
        ? `total=${dasbor.kpi.total}/${totalExpected} pusat=${dasbor.kpi.menunggu_pusat}/${menungguPusatExpected} terlambat=${dasbor.kpi.terlambat_aktif}/${terlambatAktifExpected} selesai=${dasbor.kpi.selesai}/${finalExpected}`
        : '',
    )
    record(
      'statistik_dasbor rata_rata_jam & tingkat_persetujuan cocok',
      near(dasbor?.kpi.rata_rata_jam, rataExpected) && near(dasbor?.kpi.tingkat_persetujuan, approvalExpected),
      `rata=${dasbor?.kpi.rata_rata_jam}/${rataExpected} approval=${dasbor?.kpi.tingkat_persetujuan}/${approvalExpected}`,
    )

    const rtRows = await fetchAll<{ id: string; kode: string; nama: string; rw_id: string }>('rt', 'id, kode, nama, rw_id')
    const rwRows = await fetchAll<{ id: string; kode: string; nama: string }>('rw', 'id, kode, nama')
    const rwByRegionId = new Map(rwRows.map((row) => [row.id, row]))
    const auditsByPengajuan = new Map<string, AuditDb[]>()
    for (const audit of fresh.audits) {
      const key = `${audit.jenis_layanan}|${audit.pengajuan_id}`
      const list = auditsByPengajuan.get(key)
      if (list) list.push(audit)
      else auditsByPengajuan.set(key, [audit])
    }
    for (const list of auditsByPengajuan.values()) {
      list.sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime() || a.id - b.id,
      )
    }
    const responseDurations = new Map<string, number[]>()
    for (const row of unified) {
      const profile = profilesById.get(row.warga_id)
      if (!profile) continue
      const list = auditsByPengajuan.get(`${row.jenis}|${row.id}`) ?? []
      let previous: number | null = null
      for (const audit of list) {
        const current = new Date(audit.created_at).getTime()
        if ((audit.tahap === 'rt' || audit.tahap === 'rw') && previous !== null) {
          const regionId = audit.tahap === 'rt' ? profile.rt_id : profile.rw_id
          if (regionId) {
            const key = `${audit.tahap}:${regionId}`
            const durations = responseDurations.get(key) ?? []
            durations.push((current - previous) / 3_600_000)
            responseDurations.set(key, durations)
          }
        }
        previous = current
      }
    }
    const bebanExpected: {
      tipe: string
      kode: string
      nama: string
      rw_kode: string
      total: number
      menunggu: number
      avg: number | null
    }[] = []
    for (const rt of [...rtRows].sort((a, b) => a.kode.localeCompare(b.kode))) {
      const durations = responseDurations.get(`rt:${rt.id}`) ?? []
      bebanExpected.push({
        tipe: 'rt',
        kode: rt.kode,
        nama: rt.nama,
        rw_kode: rwByRegionId.get(rt.rw_id)?.kode ?? '',
        total: unified.filter((row) => profilesById.get(row.warga_id)?.rt_id === rt.id).length,
        menunggu: unified.filter(
          (row) => profilesById.get(row.warga_id)?.rt_id === rt.id && row.status === 'menunggu_rt',
        ).length,
        avg: durations.length > 0 ? round2(durations.reduce((sum, value) => sum + value, 0) / durations.length) : null,
      })
    }
    for (const rw of [...rwRows].sort((a, b) => a.kode.localeCompare(b.kode))) {
      const durations = responseDurations.get(`rw:${rw.id}`) ?? []
      bebanExpected.push({
        tipe: 'rw',
        kode: rw.kode,
        nama: rw.nama,
        rw_kode: rw.kode,
        total: unified.filter((row) => profilesById.get(row.warga_id)?.rw_id === rw.id).length,
        menunggu: unified.filter(
          (row) => profilesById.get(row.warga_id)?.rw_id === rw.id && row.status === 'menunggu_rw',
        ).length,
        avg: durations.length > 0 ? round2(durations.reduce((sum, value) => sum + value, 0) / durations.length) : null,
      })
    }
    const bebanRpc = dasbor?.beban_kerja ?? []
    const bebanOk =
      bebanRpc.length === bebanExpected.length &&
      bebanExpected.every((expected, index) => {
        const actual = bebanRpc[index]
        return (
          actual &&
          actual.tipe === expected.tipe &&
          actual.kode === expected.kode &&
          actual.nama === expected.nama &&
          actual.rw_kode === expected.rw_kode &&
          actual.total === expected.total &&
          actual.menunggu === expected.menunggu &&
          near(actual.rata_rata_respons_jam, expected.avg)
        )
      })
    record(
      'statistik_dasbor beban_kerja cocok dengan hitungan langsung',
      bebanOk,
      JSON.stringify(bebanRpc),
    )

    const dateKeys = Array.from({ length: 30 }, (_, index) => wibDate(index - 29))
    const countsByWibDate = new Map<string, number>()
    for (const row of unified) {
      const key = toWibDate(row.submitted_at)
      countsByWibDate.set(key, (countsByWibDate.get(key) ?? 0) + 1)
    }
    const trenRpc = dasbor?.tren_30_hari ?? []
    record(
      'statistik_dasbor tren_30_hari cocok dengan hitungan langsung',
      trenRpc.length === 30 &&
        trenRpc.every(
          (item, index) => item.tanggal === dateKeys[index] && item.jumlah === (countsByWibDate.get(dateKeys[index]) ?? 0),
        ),
      `length=${trenRpc.length}`,
    )

    const distExpected = new Map<string, number>()
    for (const row of unified) {
      const key = `${row.jenis}|${row.status}`
      distExpected.set(key, (distExpected.get(key) ?? 0) + 1)
    }
    const distRpc = dasbor?.distribusi_status ?? []
    const distOk =
      distRpc.length === distExpected.size &&
      distRpc.every((item) => distExpected.get(`${item.layanan}|${item.status}`) === item.jumlah)
    record(
      'statistik_dasbor distribusi_status cocok dengan hitungan langsung',
      distOk,
      `rpc=${distRpc.length} expected=${distExpected.size}`,
    )

    const lateExpected = unified
      .filter((row) => {
        const pct = slaPersen(row.status, row.stage_entered_at)
        return pct !== null && pct > 100
      })
      .map((row) => ({
        id: row.id,
        jenis: row.jenis,
        overdue:
          (Date.now() - new Date(row.stage_entered_at).getTime()) / 3_600_000 -
          (row.status === 'menunggu_pusat' ? 48 : 24),
        stageIso: row.stage_entered_at,
      }))
      .sort(
        (a, b) =>
          b.overdue - a.overdue ||
          a.stageIso.localeCompare(b.stageIso) ||
          a.jenis.localeCompare(b.jenis) ||
          a.id.localeCompare(b.id),
      )
      .slice(0, 20)
    const lateRpcIds = (dasbor?.terlambat_aktif ?? []).map((item) => item.id)
    record(
      'statistik_dasbor terlambat_aktif cocok dan urut paling lama',
      JSON.stringify(lateRpcIds) === JSON.stringify(lateExpected.map((item) => item.id)),
      `rpc=${lateRpcIds.length} expected=${lateExpected.length}`,
    )
    const latestAuditsRes = await service
      .from('audit_log')
      .select('id, jenis_layanan, pengajuan_id, aksi, tahap, actor_nama, created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(10)
    const latestAudits = (latestAuditsRes.data ?? []) as AuditDb[]
    const aktivitasRpc = dasbor?.aktivitas_terbaru ?? []
    record(
      'statistik_dasbor aktivitas_terbaru cocok dengan 10 audit terbaru',
      JSON.stringify(aktivitasRpc.map((item) => item.id)) === JSON.stringify(latestAudits.map((item) => item.id)),
      `rpc=${aktivitasRpc.length}`,
    )
    const kodeByKey = new Map(unified.map((row) => [`${row.jenis}|${row.id}`, row.kode_resi]))
    record(
      'statistik_dasbor aktivitas_terbaru memuat kode resi yang benar',
      latestAudits.every(
        (audit, index) =>
          aktivitasRpc[index]?.kode_resi === (kodeByKey.get(`${audit.jenis_layanan}|${audit.pengajuan_id}`) ?? null),
      ),
    )

    const wilayahCases: {
      label: string
      email: string
      tipe: string
      kode: string
      nama: string
      waiting: string
      scope: (profile: ProfileLite) => boolean
    }[] = [
      {
        label: 'Admin RT 001',
        email: 'admin.rt001@ladesa.demo',
        tipe: 'rt',
        kode: 'RT 001',
        nama: 'RT 001 / RW 01',
        waiting: 'menunggu_rt',
        scope: (p) => p.rt_id === sessionFor('admin.rt001@ladesa.demo').profile.rt_id,
      },
      {
        label: 'Admin RT 003',
        email: 'admin.rt003@ladesa.demo',
        tipe: 'rt',
        kode: 'RT 003',
        nama: 'RT 003 / RW 02',
        waiting: 'menunggu_rt',
        scope: (p) => p.rt_id === sessionFor('admin.rt003@ladesa.demo').profile.rt_id,
      },
      {
        label: 'Admin RW 01',
        email: 'admin.rw01@ladesa.demo',
        tipe: 'rw',
        kode: 'RW 01',
        nama: 'RW 01 / Desa Sumbermakmur',
        waiting: 'menunggu_rw',
        scope: (p) => p.rw_id === sessionFor('admin.rw01@ladesa.demo').profile.rw_id,
      },
      {
        label: 'Admin RW 02',
        email: 'admin.rw02@ladesa.demo',
        tipe: 'rw',
        kode: 'RW 02',
        nama: 'RW 02 / Desa Sumbermakmur',
        waiting: 'menunggu_rw',
        scope: (p) => p.rw_id === sessionFor('admin.rw02@ladesa.demo').profile.rw_id,
      },
      {
        label: 'Admin Pusat',
        email: 'admin.pusat@ladesa.demo',
        tipe: 'pusat',
        kode: 'DESA',
        nama: 'Desa Sumbermakmur',
        waiting: 'menunggu_pusat',
        scope: () => true,
      },
    ]
    const cutoff30 = Date.now() - 30 * 86_400_000
    for (const item of wilayahCases) {
      const session = sessionFor(item.email)
      const scoped = unified.filter((row) => {
        const profile = profilesById.get(row.warga_id)
        return Boolean(profile && item.scope(profile))
      })
      const waitingRows = scoped.filter((row) => row.status === item.waiting)
      const expectedLingkup = { tipe: item.tipe, kode: item.kode, nama: item.nama }
      const expectedMenunggu = {
        surat: waitingRows.filter((row) => row.jenis === 'surat').length,
        pengaduan: waitingRows.filter((row) => row.jenis === 'pengaduan').length,
        bansos: waitingRows.filter((row) => row.jenis === 'bansos').length,
        aset: waitingRows.filter((row) => row.jenis === 'aset').length,
      }
      const expectedTotalMenunggu =
        expectedMenunggu.surat + expectedMenunggu.pengaduan + expectedMenunggu.bansos + expectedMenunggu.aset
      const expectedMendekati = waitingRows.filter((row) => {
        const pct = slaPersen(row.status, row.stage_entered_at)
        return pct !== null && pct > 75 && pct <= 100
      }).length
      const expectedTerlambat = waitingRows.filter((row) => {
        const pct = slaPersen(row.status, row.stage_entered_at)
        return pct !== null && pct > 100
      }).length
      const expectedSelesai30 = scoped.filter(
        (row) => row.success && row.decision_at !== null && row.decision_at >= cutoff30,
      ).length
      const res = await rpcCall<StatistikWilayahData>(session.client, 'statistik_wilayah', {})
      const actual = res.data
      const ok = Boolean(
        !res.error &&
          actual &&
          actual.lingkup.tipe === expectedLingkup.tipe &&
          actual.lingkup.kode === expectedLingkup.kode &&
          actual.lingkup.nama === expectedLingkup.nama &&
          actual.menunggu.surat === expectedMenunggu.surat &&
          actual.menunggu.pengaduan === expectedMenunggu.pengaduan &&
          actual.menunggu.bansos === expectedMenunggu.bansos &&
          actual.menunggu.aset === expectedMenunggu.aset &&
          actual.menunggu.total === expectedTotalMenunggu &&
          actual.mendekati_tenggat === expectedMendekati &&
          actual.terlambat === expectedTerlambat &&
          actual.selesai_30_hari === expectedSelesai30,
      )
      record(
        `${item.label} statistik_wilayah cocok dengan hitungan langsung`,
        ok,
        res.error?.message ??
          `rpc=${JSON.stringify(actual)} expected=${JSON.stringify({
            lingkup: expectedLingkup,
            menunggu: { ...expectedMenunggu, total: expectedTotalMenunggu },
            mendekati_tenggat: expectedMendekati,
            terlambat: expectedTerlambat,
            selesai_30_hari: expectedSelesai30,
          })}`,
      )
    }

    expectRpcError(
      'Warga ditolak memanggil statistik_wilayah',
      await rpcCall(cBudi, 'statistik_wilayah', {}),
      'AKSES_DITOLAK',
    )
    expectRpcError(
      'Admin RT ditolak memanggil statistik_dasbor',
      await rpcCall(cRt1, 'statistik_dasbor', {}),
      'AKSES_DITOLAK',
    )
    const anonDasbor = await rpcCall(anonClient, 'statistik_dasbor', {})
    record('anon ditolak memanggil statistik_dasbor', Boolean(anonDasbor.error), 'tidak ada error')
    const anonWilayah = await rpcCall(anonClient, 'statistik_wilayah', {})
    record('anon ditolak memanggil statistik_wilayah', Boolean(anonWilayah.error), 'tidak ada error')
    const anonKetersediaan = await rpcCall(anonClient, 'ketersediaan_aset', {
      p_aset_id: asetTestId,
      p_tanggal_mulai: wibDate(10),
      p_tanggal_selesai: wibDate(11),
    })
    record('anon ditolak memanggil ketersediaan_aset', Boolean(anonKetersediaan.error), 'tidak ada error')
    const anonAjukan = await rpcCall(anonClient, 'ajukan_surat', { p_jenis_kode: 'SKD', p_data: skdData })
    record('anon ditolak memanggil RPC pengajuan', Boolean(anonAjukan.error), 'tidak ada error')

    const escalateRole = await cBudi.from('profiles').update({ role: 'admin_pusat' }).eq('id', budiId)
    const budiAfterEscalate = await service.from('profiles').select('role').eq('id', budiId).single()
    record(
      'Warga 1 ditolak eskalasi kolom role pada profiles',
      Boolean(escalateRole.error) && budiAfterEscalate.data?.role === 'warga',
      escalateRole.error?.message ?? `role=${budiAfterEscalate.data?.role}`,
    )

    const escalateRegion = await cBudi
      .from('profiles')
      .update({ rt_id: sessionFor('admin.rt003@ladesa.demo').profile.rt_id })
      .eq('id', budiId)
    record(
      'Warga 1 ditolak mengubah kolom rt_id pada profiles',
      Boolean(escalateRegion.error),
      escalateRegion.error?.message ?? 'update berhasil',
    )

    expectRpcError(
      'Warga ditolak memanggil aksi_pengaduan',
      await rpcCall(cBudi, 'aksi_pengaduan', { p_id: pengaduanAId, p_aksi: 'setujui', p_catatan: 'Catatan eskalasi warga.' }),
      'AKSES_DITOLAK',
    )
    expectRpcError(
      'Warga ditolak memanggil aksi_bansos',
      await rpcCall(cBudi, 'aksi_bansos', { p_id: regAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )
    expectRpcError(
      'Warga ditolak memanggil aksi_peminjaman',
      await rpcCall(cBudi, 'aksi_peminjaman', { p_id: pinjamAId, p_aksi: 'setujui', p_catatan: null }),
      'AKSES_DITOLAK',
    )
    expectRpcError(
      'Admin RT ditolak memanggil kelola_program_bansos',
      await rpcCall(cRt1, 'kelola_program_bansos', { p_mode: 'buka', p_id: program1Id, p_data: {} }),
      'AKSES_DITOLAK',
    )
    expectRpcError(
      'Admin RW ditolak memanggil kelola_aset',
      await rpcCall(cRw1, 'kelola_aset', { p_mode: 'nonaktif', p_id: asetTestId, p_data: {} }),
      'AKSES_DITOLAK',
    )
    const eskalasiSurat = await rpcCall<RpcCreate>(cBudi, 'ajukan_surat', { p_jenis_kode: 'SKD', p_data: skdData })
    const eskalasiSuratId = eskalasiSurat.data?.id ?? ''
    if (eskalasiSuratId) state.createdIds.surat.push(eskalasiSuratId)
    if (eskalasiSuratId) {
      expectRpcError(
        'Admin Pusat ditolak memproses surat yang masih menunggu_rt',
        await rpcCall(cPusat, 'aksi_surat', { p_id: eskalasiSuratId, p_aksi: 'setujui', p_catatan: null }),
        'AKSES_DITOLAK',
      )
      await rpcCall(cRt1, 'aksi_surat', { p_id: eskalasiSuratId, p_aksi: 'setujui', p_catatan: null })
      expectRpcError(
        'Admin RT 001 ditolak memproses surat yang sudah menunggu_rw',
        await rpcCall(cRt1, 'aksi_surat', { p_id: eskalasiSuratId, p_aksi: 'setujui', p_catatan: null }),
        'AKSES_DITOLAK',
      )
    }

    const piiProfiles = await fetchAll<{ id: string; nama_lengkap: string; nik: string; alamat: string }>(
      'profiles',
      'id, nama_lengkap, nik, alamat',
    )
    const piiTokens = new Set<string>()
    for (const profile of piiProfiles) {
      if (profile.id !== budiId && profile.id !== sitiId) continue
      for (const token of profile.nama_lengkap.split(/\s+/)) if (token.length >= 3) piiTokens.add(token)
      piiTokens.add(profile.nik)
      piiTokens.add(profile.alamat)
    }
    const publicPayloads = [
      { label: 'layanan_publik', value: layananRes.data },
      { label: 'program_bansos_publik', value: programPublikRes.data },
      { label: 'aset_publik', value: asetPublikRes.data },
      { label: 'verifikasi_surat', value: verifikasiData },
      { label: 'statistik_publik', value: statPublikRes.data },
      ...lacakResults.map((value, index) => ({ label: `lacak_${index}`, value })),
    ]
    const leaked = publicPayloads.filter((item) => {
      const text = JSON.stringify(item.value ?? '')
      for (const token of piiTokens) {
        if (text.includes(token)) return true
      }
      return false
    })
    record(
      'Semua respons RPC publik bebas PII',
      leaked.length === 0,
      leaked.map((item) => item.label).join(','),
    )

    state.fixturePath = `${budiId}/rls-foto-${Date.now()}.jpg`
    const fixtureResi = makeResi('ADU')
    const fixtureInsert = await service
      .from('pengaduan')
      .insert({
        kode_resi: fixtureResi,
        warga_id: budiId,
        kategori: 'Lainnya',
        judul: 'Uji RLS foto sementara',
        deskripsi: 'Data sementara untuk menguji kebijakan akses foto pengaduan.',
        foto_path: state.fixturePath,
        status: 'menunggu_rt',
        stage_entered_at: nowIso,
        submitted_at: nowIso,
      })
      .select('id')
      .single()
    let storageReady = false
    if (fixtureInsert.error || !fixtureInsert.data) {
      record('persiapan fixture storage', false, fixtureInsert.error?.message ?? 'tidak ada id')
    } else {
      state.fixturePengaduanId = String(fixtureInsert.data.id)
      const uploadRes = await service.storage
        .from('pengaduan-foto')
        .upload(state.fixturePath, new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), {
          contentType: 'image/jpeg',
          upsert: true,
        })
      if (uploadRes.error) {
        record('persiapan fixture storage', false, uploadRes.error.message)
      } else {
        storageReady = true
      }
    }

    if (storageReady && state.fixturePath) {
      const fixturePath = state.fixturePath
      const sign = async (client: SbClient) => {
        const res = await client.storage.from('pengaduan-foto').createSignedUrl(fixturePath, 60)
        return { ok: !res.error && Boolean(res.data), error: res.error?.message }
      }

      const serviceSign = await sign(service)
      record('service_role dapat membaca objek fixture storage', serviceSign.ok, serviceSign.error)

      const storageChecks: { label: string; client: SbClient; allowed: boolean }[] = [
        { label: 'anon ditolak baca objek storage pengaduan', client: anonClient, allowed: false },
        { label: 'Warga 2 ditolak baca foto Warga 1', client: sessionFor('warga2@ladesa.demo').client, allowed: false },
        { label: 'Warga 1 dapat membaca foto miliknya', client: budiSession.client, allowed: true },
        { label: 'Admin RT 001 dapat membaca foto pengaduan RT 001', client: sessionFor('admin.rt001@ladesa.demo').client, allowed: true },
        { label: 'Admin RT 003 ditolak baca foto pengaduan RT 001', client: sessionFor('admin.rt003@ladesa.demo').client, allowed: false },
        { label: 'Admin RW 01 dapat membaca foto pengaduan RW 01', client: sessionFor('admin.rw01@ladesa.demo').client, allowed: true },
        { label: 'Admin RW 02 ditolak baca foto pengaduan RW 01', client: sessionFor('admin.rw02@ladesa.demo').client, allowed: false },
        { label: 'Admin Pusat dapat membaca foto pengaduan semua wilayah', client: pusatSession.client, allowed: true },
      ]
      for (const check of storageChecks) {
        const res = await sign(check.client)
        const ok = check.allowed ? res.ok : !res.ok
        record(check.label, ok, res.error ?? (res.ok ? 'signed URL berhasil' : 'signed URL gagal'))
      }

      const anonList = await anonClient.storage.from('pengaduan-foto').list(budiId)
      record(
        'anon ditolak list objek storage pengaduan',
        Boolean(anonList.error) || (anonList.data ?? []).length === 0,
        anonList.error?.message ?? `items=${(anonList.data ?? []).length}`,
      )
      const anonUpload = await anonClient.storage
        .from('pengaduan-foto')
        .upload(`${budiId}/anon-upload-${Date.now()}.jpg`, new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), {
          contentType: 'image/jpeg',
        })
      record(
        'anon ditolak upload ke storage pengaduan',
        Boolean(anonUpload.error),
        anonUpload.error?.message ?? 'upload berhasil tanpa error',
      )
      await anonClient.storage.from('pengaduan-foto').remove([fixturePath])
      const serviceSignAfterAnonRemove = await sign(service)
      record(
        'anon ditolak menghapus objek storage pengaduan',
        serviceSignAfterAnonRemove.ok,
        serviceSignAfterAnonRemove.error ?? 'objek terhapus',
      )
    }
  } finally {
    await cleanup()
  }
}

main()
  .then(() => {
    console.log(`Ringkasan: ${state.pass} PASS, ${state.fail} FAIL`)
    process.exit(state.fail > 0 ? 1 : 0)
  })
  .catch((error) => {
    const message = error instanceof Error ? error.message : 'kegagalan tidak diketahui'
    console.log(`FAIL persiapan - ${message}`)
    process.exit(1)
  })
