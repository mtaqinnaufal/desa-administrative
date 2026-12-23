import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CheckCircle2, Clock3, FileText, HandHeart, Package, Search, ShieldCheck } from 'lucide-react'
import { Alert, Badge, Button, Card, Input } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader, StatCard, StatusBadge, Timeline } from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka, formatJam, formatPersen, formatTanggal } from '@/lib/format'
import { STATUS_LABEL } from '@/lib/status'
import type { JenisLayanan } from '@/types/domain'
import { fetchAsetPublik, fetchLayananPublik, fetchProgramPublik, fetchStatistikPublik, lacakPengajuan } from './data'

const MODUL_LABEL: Record<JenisLayanan, string> = { surat: 'Surat', pengaduan: 'Pengaduan', bansos: 'Bantuan sosial', aset: 'Peminjaman aset' }
const MODUL_ICON = { surat: FileText, pengaduan: ShieldCheck, bansos: HandHeart, aset: Package }

function QueryError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorState message={extractErrorMessage(error)} onRetry={retry} />
}

function Hero({ title, subtitle }: { title: string; subtitle: string }) {
  return <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-teal-950 via-teal-900 to-emerald-800 px-6 py-12 text-white sm:px-10 sm:py-16">
    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-200">Desa Sumbermakmur · Sukamaju · Cendana</p>
    <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">{title}</h1>
    <p className="mt-4 max-w-2xl text-base leading-7 text-teal-50 sm:text-lg">{subtitle}</p>
    <div className="mt-7 flex flex-wrap gap-3">
      <Link to="/masuk" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Ajukan layanan <ArrowRight aria-hidden="true" className="size-4" /></Link>
      <Link to="/lacak" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/50 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Lacak pengajuan</Link>
    </div>
  </section>
}

export function BerandaPublik() {
  const stats = useQuery({ queryKey: ['publik', 'statistik'], queryFn: fetchStatistikPublik })
  const programs = useQuery({ queryKey: ['publik', 'program'], queryFn: fetchProgramPublik })
  const assets = useQuery({ queryKey: ['publik', 'aset'], queryFn: fetchAsetPublik })
  const layanan = useQuery({ queryKey: ['publik', 'layanan'], queryFn: fetchLayananPublik })
  return <div className="grid gap-10">
    <Hero title="Layanan desa, lebih dekat dan transparan." subtitle="Informasi layanan, program bantuan, dan fasilitas Desa Sumbermakmur tersedia dalam satu portal. Pantau pengajuan kapan saja dengan kode resi." />
    <section aria-label="Ringkasan empat layanan">
      <PageHeader title="Layanan untuk warga" description="Empat layanan yang dapat diajukan dan dipantau melalui portal desa." />
      {layanan.isPending ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Memuat layanan" aria-busy="true">{Array.from({ length: 4 }, (_, i) => <Card key={i} className="h-36 animate-pulse bg-slate-100" />)}</div> : layanan.isError ? <QueryError error={layanan.error} retry={() => void layanan.refetch()} /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{layanan.data.layanan.map((item) => {
        const Icon = MODUL_ICON[item.kode]
        return <Card key={item.kode} className="p-5"><Icon aria-hidden="true" className="size-6 text-teal-800" /><h2 className="mt-4 font-bold text-slate-950">{item.nama}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{item.deskripsi}</p></Card>
      })}</div>}
      <Link to="/layanan" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-teal-900 underline-offset-4 hover:underline">Pelajari semua layanan <ArrowRight aria-hidden="true" className="size-4" /></Link>
    </section>
    <section aria-labelledby="statistik-title" className="grid gap-4">
      <PageHeader title="Ringkasan layanan" description="Statistik agregat, tanpa identitas pribadi." />
      {stats.isPending ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Memuat statistik" aria-busy="true">{Array.from({ length: 4 }, (_, i) => <Card key={i} className="h-28 animate-pulse bg-slate-100" />)}</div> : stats.isError ? <QueryError error={stats.error} retry={() => void stats.refetch()} /> : <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><StatCard label="Total pengajuan" value={formatAngka(stats.data.total)} /><StatCard label="Rata-rata waktu proses" value={formatJam(stats.data.rata_rata_jam)} icon={<Clock3 aria-hidden="true" />} /><StatCard label="Tingkat persetujuan" value={formatPersen(stats.data.tingkat_persetujuan)} icon={<CheckCircle2 aria-hidden="true" />} />{(Object.keys(MODUL_LABEL) as JenisLayanan[]).map((key) => <StatCard key={key} label={`${MODUL_LABEL[key]} · selesai`} value={formatAngka(stats.data.per_modul[key].final_sukses)} hint={`${formatAngka(stats.data.per_modul[key].total)} pengajuan`} />)}</div>
        <Card className="p-5"><h2 className="font-bold text-slate-950">Pengaduan menurut kategori</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{stats.data.pengaduan_per_kategori.map((item) => <div key={item.kategori} className="rounded-xl bg-slate-50 p-4"><p className="font-semibold text-slate-800">{item.kategori}</p><p className="mt-1 text-sm text-slate-600">{formatAngka(item.selesai)} selesai dari {formatAngka(item.total)}</p></div>)}</div></Card>
      </>}
    </section>
    <section aria-labelledby="program-title" className="grid gap-4"><PageHeader title="Program bantuan sosial" description="Status program dan kuota terbaru." actions={<Link className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50" to="/bansos">Semua program</Link>} />
      {programs.isPending ? <Card className="h-32 animate-pulse bg-slate-100" aria-label="Memuat program bantuan" aria-busy="true" /> : programs.isError ? <QueryError error={programs.error} retry={() => void programs.refetch()} /> : programs.data.length === 0 ? <EmptyState title="Belum ada program" description="Informasi program bantuan akan ditampilkan di sini." /> : <div className="grid gap-4 md:grid-cols-2">{programs.data.slice(0, 4).map((p) => <Card key={p.id} className="p-5"><div className="flex flex-wrap items-center justify-between gap-2"><Badge tone={p.dibuka ? 'green' : 'neutral'}>{p.dibuka ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup'}</Badge><span className="text-sm text-slate-600">{p.kategori}</span></div><h2 className="mt-3 text-lg font-bold">{p.nama}</h2><p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.deskripsi}</p><p className="mt-3 text-sm text-slate-700">Kuota terisi {formatAngka(p.terisi)} / {formatAngka(p.kuota)}</p></Card>)}</div>}
    </section>
    <section aria-labelledby="aset-title" className="grid gap-4"><PageHeader title="Katalog aset desa" description="Peralatan dan fasilitas yang tersedia untuk dipinjam warga." actions={<Link className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50" to="/aset">Lihat katalog aset</Link>} />
      {assets.isPending ? <Card className="h-28 animate-pulse bg-slate-100" aria-label="Memuat katalog aset" aria-busy="true" /> : assets.isError ? <QueryError error={assets.error} retry={() => void assets.refetch()} /> : assets.data.length === 0 ? <EmptyState title="Belum ada aset aktif" description="Katalog akan diperbarui saat aset tersedia." /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{assets.data.slice(0, 3).map((asset) => <Card key={asset.id} className="p-5"><Badge>{asset.kategori}</Badge><h2 className="mt-3 font-bold">{asset.nama}</h2><p className="mt-2 text-sm text-slate-600">{asset.deskripsi}</p><p className="mt-3 text-sm font-medium">Stok {formatAngka(asset.stok_total)} · {asset.kondisi}</p></Card>)}</div>}
    </section>
    <Alert tone="info" title="Data simulasi">Portal ini menggunakan data fiktif untuk simulasi layanan Desa Sumbermakmur.</Alert>
  </div>
}

export function LayananPublikPage() {
  const query = useQuery({ queryKey: ['publik', 'layanan'], queryFn: fetchLayananPublik })
  if (query.isPending) return <Card className="h-48 animate-pulse bg-slate-100" aria-label="Memuat informasi layanan" aria-busy="true" />
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />
  const { data } = query
  return <div className="grid gap-8"><PageHeader title="Informasi layanan" description={`${data.desa.nama}, Kec. ${data.desa.kecamatan}, Kab. ${data.desa.kabupaten}`} />
    <div className="grid gap-4 sm:grid-cols-2">{data.layanan.map((item) => <Card key={item.kode} className="p-5"><h2 className="text-lg font-bold">{item.nama}</h2><p className="mt-2 text-slate-600">{item.deskripsi}</p></Card>)}</div>
    <section><PageHeader title="Jenis surat dan persyaratan" description="Siapkan dokumen yang diperlukan sebelum mengajukan." /><div className="grid gap-4 md:grid-cols-2">{data.jenis_surat.map((surat) => <Card key={surat.kode} className="p-5"><p className="text-sm font-semibold text-teal-800">{surat.kode}</p><h3 className="mt-1 text-lg font-bold">{surat.nama}</h3><p className="mt-2 text-sm text-slate-600">{surat.deskripsi}</p><ul className="mt-4 list-inside list-disc space-y-1 text-sm text-slate-700">{surat.persyaratan.map((item) => <li key={item}>{item}</li>)}</ul></Card>)}</div></section>
    <Card className="p-6"><h2 className="text-xl font-bold">Alur persetujuan</h2><ol className="mt-4 grid gap-3 sm:grid-cols-3">{['Verifikasi Admin RT', 'Verifikasi Admin RW', 'Keputusan Admin Pusat'].map((step, i) => <li key={step} className="rounded-xl bg-slate-50 p-4"><p className="text-sm font-semibold text-teal-800">Tahap {i + 1}</p><p className="mt-1 font-medium">{step}</p></li>)}</ol><p className="mt-5 flex items-start gap-2 text-sm text-slate-600"><Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />Target waktu: RT {data.sla.rt} jam, RW {data.sla.rw} jam, Admin Pusat {data.sla.pusat} jam.</p></Card>
      <Link className="inline-flex min-h-11 w-fit items-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800" to="/masuk">Masuk untuk mengajukan layanan</Link>
  </div>
}

export function BansosPublikPage() {
  const query = useQuery({ queryKey: ['publik', 'program'], queryFn: fetchProgramPublik })
  if (query.isPending) return <Card className="h-48 animate-pulse bg-slate-100" aria-label="Memuat program bantuan" aria-busy="true" />
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />
  return <div className="grid gap-6"><PageHeader title="Program bantuan sosial" description="Lihat jadwal, persyaratan, dan kuota program bantuan." />{query.data.length === 0 ? <EmptyState title="Belum ada program bantuan" description="Program baru akan muncul di halaman ini." /> : <div className="grid gap-4 lg:grid-cols-2">{query.data.map((p) => <Card key={p.id} className="p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-2"><Badge tone={p.dibuka ? 'green' : 'neutral'}>{p.dibuka ? 'Dibuka' : 'Ditutup'}</Badge><Badge tone="blue">{p.kategori}</Badge></div><h2 className="mt-3 text-xl font-bold">{p.nama}</h2><p className="mt-2 text-slate-600">{p.deskripsi}</p><dl className="mt-5 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-500">Periode</dt><dd className="mt-1 font-medium">{formatTanggal(p.periode_mulai)} – {formatTanggal(p.periode_selesai)}</dd></div><div><dt className="text-slate-500">Kuota terisi</dt><dd className="mt-1 font-medium">{formatAngka(p.terisi)} / {formatAngka(p.kuota)}</dd></div></dl><h3 className="mt-5 font-semibold">Persyaratan</h3><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-600">{p.syarat.map((s) => <li key={s}>{s}</li>)}</ul><Link className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800" to="/masuk">{p.dibuka ? 'Masuk untuk mendaftar' : 'Masuk ke portal warga'}</Link></Card>)}</div>}</div>
}

export function AsetPublikPage() {
  const query = useQuery({ queryKey: ['publik', 'aset'], queryFn: fetchAsetPublik })
  if (query.isPending) return <Card className="h-48 animate-pulse bg-slate-100" aria-label="Memuat katalog aset" aria-busy="true" />
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />
  return <div className="grid gap-6"><PageHeader title="Katalog aset desa" description="Informasi ketersediaan aset Desa Sumbermakmur. Data peminjam tidak ditampilkan." />{query.data.length === 0 ? <EmptyState title="Belum ada aset tersedia" description="Katalog aset aktif akan ditampilkan di sini." /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{query.data.map((aset) => <Card key={aset.id} className="p-5"><Badge tone="blue">{aset.kategori}</Badge><h2 className="mt-3 text-lg font-bold">{aset.nama}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{aset.deskripsi}</p><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-500">Stok total</dt><dd className="mt-1 font-semibold">{formatAngka(aset.stok_total)}</dd></div><div><dt className="text-slate-500">Kondisi</dt><dd className="mt-1 font-semibold">{aset.kondisi}</dd></div></dl></Card>)}</div>}<Link className="inline-flex min-h-11 w-fit items-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800" to="/masuk">Masuk untuk mengajukan peminjaman</Link></div>
}

const RECEIPT_PATTERN = /^LDS-(SRT|ADU|BNS|ASET)-\d{4}-[A-HJ-NP-Z2-9]{6}$/

function TrackResult({ code }: { code: string }) {
  const query = useQuery({ queryKey: ['publik', 'lacak', code], queryFn: () => lacakPengajuan(code), retry: false })
  if (query.isPending) return <Card className="h-48 animate-pulse bg-slate-100" aria-label="Memuat pelacakan" aria-busy="true" />
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />
  if (!query.data.ditemukan || !query.data.jenis_layanan || !query.data.status) return <Alert tone="info" title="Pengajuan tidak ditemukan">Kode belum dapat ditemukan. Periksa kembali kode resi Anda.</Alert>
  const items = (query.data.linimasa ?? []).map((item, i) => ({ key: `${item.waktu}-${i}`, waktu: item.waktu, aksi: item.aksi, tahap: item.tahap }))
  return <Card className="grid gap-5 p-5 sm:p-7"><div><p className="text-sm text-slate-500">{MODUL_LABEL[query.data.jenis_layanan]}</p><h2 className="mt-1 break-all text-xl font-bold">{query.data.kode_resi}</h2></div><div className="flex flex-wrap items-center gap-3"><StatusBadge status={query.data.status} jenis={query.data.jenis_layanan} /><span className="text-sm text-slate-600">{STATUS_LABEL[query.data.status]}</span></div><div><h3 className="mb-4 font-bold">Linimasa pengajuan</h3><Timeline items={items} showActor={false} showNotes={false} /></div></Card>
}

export function LacakPublikPage() {
  const { kode } = useParams()
  const navigate = useNavigate()
  const [value, setValue] = useState(kode ?? '')
  const [error, setError] = useState('')
  const [searchedCode, setSearchedCode] = useState<string | null>(null)
  const normalized = kode?.trim().toUpperCase()
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = value.trim().toUpperCase()
    if (!RECEIPT_PATTERN.test(next)) { setError('Format kode resi belum sesuai. Periksa kode dan coba lagi.'); return }
    setError('')
    setSearchedCode(next)
    navigate(`/lacak/${encodeURIComponent(next)}`)
  }
  const codeForQuery = normalized && normalized === searchedCode ? normalized : null
  return <div className="grid gap-6"><PageHeader title="Lacak pengajuan" description="Masukkan kode resi untuk melihat status dan linimasa tanpa informasi pribadi." /><Card className="p-5 sm:p-7"><form onSubmit={onSubmit} noValidate><label htmlFor="kode-resi" className="block text-sm font-semibold text-slate-800">Kode resi</label><p id="kode-hint" className="mt-1 text-sm text-slate-600">Format: LDS-SRT-YYMM-XXXXXX (berlaku juga untuk ADU, BNS, dan ASET).</p><div className="mt-3 flex flex-col gap-3 sm:flex-row"><Input id="kode-resi" value={value} onChange={(e) => { setValue(e.target.value.toUpperCase()); if (error) setError('') }} placeholder="LDS-SRT-2612-ABC234" aria-describedby={error ? 'kode-hint kode-error' : 'kode-hint'} invalid={Boolean(error)} autoCapitalize="characters" autoComplete="off" /> <Button type="submit"><Search aria-hidden="true" className="size-4" />Lacak</Button></div>{error && <p id="kode-error" className="mt-2 text-sm font-medium text-red-800" role="alert">{error}</p>}</form></Card>{codeForQuery && <TrackResult key={codeForQuery} code={codeForQuery} />}{normalized && !RECEIPT_PATTERN.test(normalized) && <Alert tone="info" title="Kode resi belum sesuai">Periksa format kode resi. Jika masih belum ditemukan, pastikan kode yang dimasukkan benar.</Alert>}<p className="text-sm text-slate-600">Butuh mengajukan layanan? <Link className="font-semibold text-teal-900 underline" to="/masuk">Masuk ke portal warga</Link>.</p></div>
}

