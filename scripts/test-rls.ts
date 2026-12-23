import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

loadEnv({ path: resolve(process.cwd(), '.env.local') })

type Role = 'warga' | 'admin_rt' | 'admin_rw' | 'admin_pusat'
type ProfileLite = { id: string; rt_id: string | null; rw_id: string | null; role: Role; nama_lengkap: string }
type PengajuanRow = { id: string; warga_id: string; kode_resi: string; status: string; updated_at: string }
type AuditLite = { id: number; jenis_layanan: string; pengajuan_id: string; catatan: string | null }
type SbClient = SupabaseClient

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
