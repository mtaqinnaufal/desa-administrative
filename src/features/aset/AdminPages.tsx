import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import type { Aset, AsetKategori, AsetKondisi, PeminjamanAset, StatusAset } from '@/types/domain'
import type { TimelineItem } from '@/components/workflow'
import { Alert, Badge, Button, Card, ConfirmDialog, Dialog, Field, Input, Select, Skeleton, Textarea } from '@/components/ui'
import { ApprovalPanel, EmptyState, ErrorState, PageHeader, SlaBadge, StatusBadge, Timeline } from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatTanggal, formatTanggalJam, todayWIB } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import {
  ASET_KATEGORI,
  ASET_KONDISI,
  auditKeTimeline,
  fetchAuditPeminjaman,
  fetchPeminjamanDetail,
  fetchSemuaAset,
  fetchSemuaPeminjaman,
} from './data'

const statuses: StatusAset[] = ['menunggu_rt', 'menunggu_rw', 'menunggu_pusat', 'revisi', 'disetujui', 'dipinjam', 'dikembalikan', 'ditolak', 'dibatalkan']
const statusLabels: Record<StatusAset, string> = {
  menunggu_rt: 'Menunggu Verifikasi RT',
  menunggu_rw: 'Menunggu Verifikasi RW',
  menunggu_pusat: 'Menunggu Keputusan Admin Pusat',
  revisi: 'Perlu Revisi Warga',
  disetujui: 'Disetujui',
  dipinjam: 'Dipinjam',
  dikembalikan: 'Dikembalikan',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
}

const asetSchema = z.object({
  nama: z.string().trim().min(3, 'Nama aset minimal 3 karakter.').max(150, 'Nama aset maksimal 150 karakter.'),
  kategori: z.enum(ASET_KATEGORI),
  deskripsi: z.string().trim().min(1, 'Deskripsi wajib diisi.').max(1000, 'Deskripsi maksimal 1.000 karakter.'),
  stok_total: z.number().int('Stok harus berupa bilangan bulat.').min(0, 'Stok minimal 0.'),
  kondisi: z.enum(ASET_KONDISI),
})
type AsetValues = z.infer<typeof asetSchema>

export function AsetAdminDetailPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['aset', 'peminjaman', id], queryFn: () => fetchPeminjamanDetail(id), enabled: Boolean(id) })
  const audit = useQuery({ queryKey: ['aset', 'peminjaman', id, 'audit'], queryFn: () => fetchAuditPeminjaman(id), enabled: Boolean(id && query.data) })
  const [returnOpen, setReturnOpen] = useState(false)
  const [catatan, setCatatan] = useState('')
  const [returnError, setReturnError] = useState('')
  const returnMutation = useMutation({
    mutationFn: async () => {
      const trimmed = catatan.trim()
      if (trimmed.length < 5 || trimmed.length > 500) throw new Error('Catatan kondisi wajib diisi 5–500 karakter.')
      const { error } = await supabase.rpc('tandai_dikembalikan', { p_id: id, p_catatan: trimmed })
      if (error) throw error
    },
    onSuccess: async () => { toast.success('Pengembalian aset berhasil dicatat.'); setReturnOpen(false); setCatatan(''); setReturnError(''); await queryClient.invalidateQueries({ queryKey: ['aset'] }) },
    onError: (error) => { const message = extractErrorMessage(error); setReturnError(message); toast.error(message) },
  })
  const pickupMutation = useMutation({
    mutationFn: async () => { const { error } = await supabase.rpc('tandai_dipinjam', { p_id: id }); if (error) throw error },
    onSuccess: async () => { toast.success('Peminjaman ditandai sebagai dipinjam.'); await queryClient.invalidateQueries({ queryKey: ['aset'] }) },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })

  if (query.isPending) return <DetailSkeleton />
  if (query.isError || !query.data) return <ErrorState title="Detail peminjaman belum dapat dimuat" message={query.isError ? extractErrorMessage(query.error) : 'Data tidak ditemukan atau Anda tidak memiliki akses.'} onRetry={() => void query.refetch()} />
  const item = query.data
  const terlambat = item.status === 'dipinjam' && todayWIB() > item.tanggal_selesai
  const isPusat = profile?.role === 'admin_pusat'
  const timeline: TimelineItem[] = audit.data ? auditKeTimeline(audit.data) : []
  return <div className="grid gap-6">
    <PageHeader title={`Peminjaman ${item.kode_resi}`} description="Detail pengajuan, data pemohon, tahap persetujuan, dan siklus aset." backTo={isPusat ? '/pusat/aset' : '/admin/antrean'} />
    <div className="flex flex-wrap items-center gap-2"><StatusBadge status={item.status} jenis="aset" /><SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />{terlambat && <Badge tone="red">Terlambat dikembalikan</Badge>}</div>
    {item.pemohon && <Card className="grid gap-2 p-5"><h2 className="text-lg font-bold">Data pemohon</h2><p className="font-semibold">{item.pemohon.nama_lengkap}</p><p className="text-sm text-slate-700">{item.pemohon.alamat} · {item.pemohon.rt?.kode ?? '—'} / {item.pemohon.rw?.kode ?? '—'}</p><p className="text-sm text-slate-700">NIK: {item.pemohon.nik}</p><p className="text-sm text-slate-700">Kontak: {item.pemohon.no_hp ?? '—'}</p></Card>}
    <RequestInfo item={item} />
    {!item.aset && <ErrorState title="Data aset tidak ditemukan" message="Informasi master aset tidak tersedia untuk pengajuan ini." onRetry={() => void query.refetch()} />}
    {item.aset && <Card className="grid gap-3 p-5"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">Informasi aset</h2><Badge tone={item.aset.aktif ? 'green' : 'amber'}>{item.aset.aktif ? 'Aktif' : 'Nonaktif'}</Badge></div><p className="font-semibold">{item.aset.nama} · {item.aset.kategori}</p><p className="text-sm text-slate-700">Stok total: {item.aset.stok_total} unit · Kondisi: {item.aset.kondisi}</p><p className="whitespace-pre-wrap text-sm text-slate-700">{item.aset.deskripsi}</p>{!item.aset.aktif && <Alert tone="warning" title="Aset nonaktif">Pengajuan yang sudah berjalan tetap tercatat. Admin Pusat dapat meminta revisi atau menolak sesuai kondisi.</Alert>}{item.aset.stok_total < item.jumlah && <Alert tone="warning" title="Stok katalog lebih kecil dari jumlah pengajuan">Stok sekarang {item.aset.stok_total} unit, sedangkan permintaan ini {item.jumlah} unit.</Alert>}</Card>}
    <Card className="grid gap-4 p-5 sm:p-7"><h2 className="text-lg font-bold">Linimasa persetujuan</h2>{audit.isPending ? <DetailSkeleton /> : audit.isError ? <ErrorState title="Linimasa belum dapat dimuat" message={extractErrorMessage(audit.error)} onRetry={() => void audit.refetch()} /> : <Timeline items={timeline} />}</Card>
    <ApprovalPanel jenis="aset" id={id} status={item.status} />
    {isPusat && item.status === 'disetujui' && <Card className="grid gap-3 p-5"><h2 className="font-bold">Pencatatan serah terima</h2><p className="text-sm text-slate-700">Tandai aset telah diserahkan kepada pemohon. Tanggal ambil akan dicatat otomatis.</p><Button type="button" loading={pickupMutation.isPending} onClick={() => pickupMutation.mutate()}>Tandai Dipinjam</Button></Card>}
    {isPusat && item.status === 'dipinjam' && <Card className="grid gap-3 p-5"><h2 className="font-bold">Pencatatan pengembalian</h2><p className="text-sm text-slate-700">Tanggal kembali dicatat otomatis. Catatan kondisi saat kembali wajib diisi 5–500 karakter.</p><Button type="button" onClick={() => setReturnOpen(true)}>Tandai Dikembalikan</Button></Card>}
    <Dialog open={returnOpen} onOpenChange={(open) => { if (!returnMutation.isPending) setReturnOpen(open) }} title="Tandai aset dikembalikan" description="Catat kondisi aset setelah kembali." footer={<><Button type="button" variant="outline" onClick={() => setReturnOpen(false)} disabled={returnMutation.isPending}>Batal</Button><Button type="button" loading={returnMutation.isPending} disabled={catatan.trim().length < 5 || catatan.trim().length > 500} onClick={() => returnMutation.mutate()}>Simpan pengembalian</Button></>}>
      <Field label="Catatan kondisi saat kembali" required hint={`${catatan.trim().length}/500 karakter; minimal 5 karakter.`}><Textarea rows={5} maxLength={500} value={catatan} onChange={(event) => setCatatan(event.target.value)} placeholder="Contoh: Tenda kembali lengkap dan bersih." /></Field>{returnError && <Alert className="mt-3" tone="error">{returnError}</Alert>}
    </Dialog>
  </div>
}

function RequestInfo({ item }: { item: PeminjamanAset & { aset: Aset | null } }) {
  return <Card className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7"><h2 className="text-lg font-bold sm:col-span-2">Rincian peminjaman</h2><Info label="Kode resi" value={item.kode_resi} /><Info label="Jumlah" value={`${item.jumlah} unit`} /><Info label="Tanggal mulai" value={formatTanggal(item.tanggal_mulai)} /><Info label="Tanggal selesai" value={formatTanggal(item.tanggal_selesai)} /><Info label="Keperluan" value={item.keperluan} wide /><Info label="Diajukan" value={formatTanggalJam(item.submitted_at)} /><Info label="Tanggal ambil" value={item.tanggal_ambil ? formatTanggal(item.tanggal_ambil) : 'Belum ditandai'} /><Info label="Tanggal kembali" value={item.tanggal_kembali ? formatTanggal(item.tanggal_kembali) : 'Belum dikembalikan'} />{item.catatan_kondisi_kembali && <Info label="Catatan kondisi saat kembali" value={item.catatan_kondisi_kembali} wide />}</Card>
}

export function AsetPusatPage() {
  const queryClient = useQueryClient()
  const assetsQuery = useQuery({ queryKey: ['aset', 'semua'], queryFn: fetchSemuaAset })
  const loansQuery = useQuery({ queryKey: ['aset', 'semua-peminjaman'], queryFn: fetchSemuaPeminjaman })
  const [status, setStatus] = useState<StatusAset | ''>('')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Aset | null>(null)
  const [editKey, setEditKey] = useState(0)
  const [toggleTarget, setToggleTarget] = useState<Aset | null>(null)
  const [fastReturn, setFastReturn] = useState<PeminjamanAset | null>(null)
  const [fastCatatan, setFastCatatan] = useState('')
  const [fastError, setFastError] = useState('')
  const toggleAsset = useToggleAsset(queryClient)

  const filteredLoans = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('id')
    return (loansQuery.data ?? []).filter((item) => {
      const resi = item.kode_resi.toLocaleLowerCase('id')
      const name = item.pemohon?.nama_lengkap.toLocaleLowerCase('id') ?? ''
      const asset = item.aset?.nama.toLocaleLowerCase('id') ?? ''
      return (!status || item.status === status) && (!needle || resi.includes(needle) || name.includes(needle) || asset.includes(needle))
    })
  }, [loansQuery.data, search, status])

  const fastPickup = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc('tandai_dipinjam', { p_id: id }); if (error) throw error },
    onSuccess: async () => { toast.success('Peminjaman ditandai sebagai dipinjam.'); await queryClient.invalidateQueries({ queryKey: ['aset'] }) },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
  const fastReturnMutation = useMutation({
    mutationFn: async () => {
      if (!fastReturn) throw new Error('Peminjaman tidak ditemukan.')
      if (fastCatatan.trim().length < 5 || fastCatatan.trim().length > 500) throw new Error('Catatan kondisi wajib diisi 5–500 karakter.')
      const { error } = await supabase.rpc('tandai_dikembalikan', { p_id: fastReturn.id, p_catatan: fastCatatan.trim() })
      if (error) throw error
    },
    onSuccess: async () => { toast.success('Pengembalian aset berhasil dicatat.'); setFastReturn(null); setFastCatatan(''); setFastError(''); await queryClient.invalidateQueries({ queryKey: ['aset'] }) },
    onError: (error) => { const message = extractErrorMessage(error); setFastError(message); toast.error(message) },
  })

  return <div className="grid gap-8">
    <section className="grid gap-4">
      <PageHeader title="Kelola katalog aset" description="Tambah, ubah, aktifkan, atau nonaktifkan aset tanpa menghapus riwayat." actions={<Button type="button" onClick={() => { setEditing(null); setEditKey((key) => key + 1); setFormOpen(true) }}>Tambah aset</Button>} />
      {assetsQuery.isPending ? <LoadingCards label="Memuat katalog aset" /> : assetsQuery.isError ? <ErrorState title="Katalog aset belum dapat dimuat" message={extractErrorMessage(assetsQuery.error)} onRetry={() => void assetsQuery.refetch()} /> : assetsQuery.data.length === 0 ? <EmptyState title="Belum ada aset" description="Tambahkan aset desa pertama untuk mulai menerima peminjaman." action={<Button type="button" onClick={() => { setEditing(null); setEditKey((key) => key + 1); setFormOpen(true) }}>Tambah aset</Button>} /> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{assetsQuery.data.map((aset) => <AssetAdminCard key={aset.id} aset={aset} onEdit={() => { setEditing(aset); setEditKey((key) => key + 1); setFormOpen(true) }} onToggle={() => setToggleTarget(aset)} />)}</div>}
    </section>
    <section className="grid gap-4">
      <PageHeader title="Semua peminjaman" description="Cari berdasarkan kode resi, pemohon, atau nama aset. Peminjaman terlambat dihitung dari tanggal selesai (WIB)." />
      <Card className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_16rem] sm:p-5"><Field label="Cari peminjaman"><span className="relative"><AppIcon name="search" aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" /><Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nama, aset, atau LDS-ASET…" /></span></Field><Field label="Status"><Select value={status} onChange={(event) => setStatus(event.target.value as StatusAset | '')} placeholder="Semua status" options={statuses.map((value) => ({ value, label: statusLabels[value] }))} /></Field></Card>
      {loansQuery.isPending ? <LoadingCards label="Memuat peminjaman" /> : loansQuery.isError ? <ErrorState title="Daftar peminjaman belum dapat dimuat" message={extractErrorMessage(loansQuery.error)} onRetry={() => void loansQuery.refetch()} /> : filteredLoans.length === 0 ? <EmptyState title="Tidak ada peminjaman" description="Belum ada data yang sesuai dengan filter dan pencarian." /> : <div className="grid gap-3">{filteredLoans.map((item) => <LoanCard key={item.id} item={item} onPickup={() => fastPickup.mutate(item.id)} pickupLoading={fastPickup.isPending} onReturn={() => { setFastReturn(item); setFastCatatan(''); setFastError('') }} />)}</div>}
    </section>
    <AsetFormDialog key={editKey} open={formOpen} onOpenChange={setFormOpen} aset={editing} />
    <ConfirmDialog open={Boolean(toggleTarget)} onOpenChange={(open) => { if (!open) setToggleTarget(null) }} title={toggleTarget?.aktif ? 'Nonaktifkan aset?' : 'Aktifkan aset?'} description={toggleTarget?.aktif ? 'Aset tidak akan tersedia untuk pengajuan baru. Riwayat tetap tersimpan.' : 'Aset aktif kembali dan dapat dipilih warga bila stoknya tersedia.'} confirmLabel={toggleTarget?.aktif ? 'Nonaktifkan' : 'Aktifkan'} loading={Boolean(toggleTarget && toggleAsset.isPending)} onConfirm={async () => { if (toggleTarget) await toggleAsset.mutateAsync(toggleTarget); setToggleTarget(null) }} />
    <Dialog open={Boolean(fastReturn)} onOpenChange={(open) => { if (!fastReturnMutation.isPending && !open) setFastReturn(null) }} title="Tandai aset dikembalikan" description="Catatan kondisi wajib 5–500 karakter." footer={<><Button type="button" variant="outline" onClick={() => setFastReturn(null)} disabled={fastReturnMutation.isPending}>Batal</Button><Button type="button" loading={fastReturnMutation.isPending} disabled={fastCatatan.trim().length < 5 || fastCatatan.trim().length > 500} onClick={() => fastReturnMutation.mutate()}>Simpan</Button></>}>
      <Field label="Catatan kondisi saat kembali" required hint={`${fastCatatan.trim().length}/500 karakter`}><Textarea rows={4} maxLength={500} value={fastCatatan} onChange={(event) => setFastCatatan(event.target.value)} /></Field>{fastError && <Alert className="mt-3" tone="error">{fastError}</Alert>}
    </Dialog>
  </div>

}

function useToggleAsset(queryClient: ReturnType<typeof useQueryClient>) {
  return useMutation({
    mutationFn: async (aset: Aset) => {
      const { error } = await supabase.rpc('kelola_aset', { p_mode: aset.aktif ? 'nonaktif' : 'aktifkan', p_id: aset.id, p_data: {} })
      if (error) throw error
    },
    onSuccess: async (_, aset) => { toast.success(aset.aktif ? 'Aset berhasil dinonaktifkan.' : 'Aset berhasil diaktifkan.'); await queryClient.invalidateQueries({ queryKey: ['aset'] }) },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

function AssetAdminCard({ aset, onEdit, onToggle }: { aset: Aset; onEdit: () => void; onToggle: () => void }) {
  return <Card className="grid content-start gap-3 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><h2 className="break-words font-bold">{aset.nama}</h2><Badge tone={aset.aktif ? 'green' : 'neutral'}>{aset.aktif ? 'Aktif' : 'Nonaktif'}</Badge></div><p className="text-sm text-teal-800">{aset.kategori}</p><p className="line-clamp-3 text-sm text-slate-700">{aset.deskripsi}</p><p className="text-sm text-slate-700">Stok {aset.stok_total} · kondisi {aset.kondisi}</p><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={onEdit}>Ubah</Button><Button type="button" variant={aset.aktif ? 'secondary' : 'primary'} onClick={onToggle}>{aset.aktif ? 'Nonaktifkan' : 'Aktifkan'}</Button></div></Card>
}

function AsetFormDialog({ open, onOpenChange, aset }: { open: boolean; onOpenChange: (open: boolean) => void; aset: Aset | null }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<AsetValues>({ nama: aset?.nama ?? '', kategori: aset?.kategori ?? ASET_KATEGORI[0], deskripsi: aset?.deskripsi ?? '', stok_total: aset?.stok_total ?? 0, kondisi: aset?.kondisi ?? 'Baik' })
  const [activeAset, setActiveAset] = useState(aset)
  const [errors, setErrors] = useState<Partial<Record<keyof AsetValues, string>>>({})
  const [message, setMessage] = useState('')
  const [live, setLive] = useState(false)
  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = asetSchema.safeParse(values)
      if (!parsed.success) {
        const next: typeof errors = {}
        for (const issue of parsed.error.issues) { const key = issue.path[0] as keyof AsetValues; next[key] ??= issue.message }
        setErrors(next); setLive(true); requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
        throw new Error(parsed.error.issues[0]?.message ?? 'Periksa isian aset.')
      }
      setErrors({}); setLive(false); setMessage('')
      const { error } = await supabase.rpc('kelola_aset', { p_mode: activeAset ? 'ubah' : 'buat', p_id: activeAset?.id ?? null, p_data: parsed.data })
      if (error) throw error
    },
    onSuccess: async () => { toast.success(activeAset ? 'Data aset berhasil diperbarui.' : 'Aset berhasil ditambahkan.'); setMessage(''); onOpenChange(false); await queryClient.invalidateQueries({ queryKey: ['aset'] }) },
    onError: (error) => { const text = extractErrorMessage(error); setMessage(text); toast.error(text) },
  })
  return <Dialog open={open} onOpenChange={(next) => { if (!mutation.isPending) { onOpenChange(next); if (next) { setActiveAset(aset); setValues({ nama: aset?.nama ?? '', kategori: aset?.kategori ?? ASET_KATEGORI[0], deskripsi: aset?.deskripsi ?? '', stok_total: aset?.stok_total ?? 0, kondisi: aset?.kondisi ?? 'Baik' }); setErrors({}); setMessage(''); setLive(false) } } }} title={activeAset ? 'Ubah aset' : 'Tambah aset'} description="Isi informasi katalog aset desa." footer={<><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>Batal</Button><Button type="submit" form="aset-form" loading={mutation.isPending}>{activeAset ? 'Simpan perubahan' : 'Tambah aset'}</Button></>}>
    <form id="aset-form" className="grid gap-4" noValidate onSubmit={(event) => { event.preventDefault(); mutation.mutate() }}>
      {live && Object.keys(errors).length > 0 && <Alert tone="error" title="Periksa isian berikut" aria-live="assertive">{Object.entries(errors).map(([key, value]) => <span key={key} className="block">{value}</span>)}</Alert>}
      <Field label="Nama aset" required error={errors.nama}><Input maxLength={100} value={values.nama} onChange={(event) => setValues((current) => ({ ...current, nama: event.target.value }))} /></Field>
      <Field label="Kategori" required error={errors.kategori}><Select value={values.kategori} onChange={(event) => setValues((current) => ({ ...current, kategori: event.target.value as AsetKategori }))} options={ASET_KATEGORI.map((value) => ({ value, label: value }))} /></Field>
      <Field label="Deskripsi" required error={errors.deskripsi}><Textarea rows={3} maxLength={1000} value={values.deskripsi} onChange={(event) => setValues((current) => ({ ...current, deskripsi: event.target.value }))} /></Field>
      <Field label="Stok total" required error={errors.stok_total}><Input type="number" min={0} step={1} value={values.stok_total} onChange={(event) => setValues((current) => ({ ...current, stok_total: Number(event.target.value) }))} /></Field>
      <Field label="Kondisi" required error={errors.kondisi}><Select value={values.kondisi} onChange={(event) => setValues((current) => ({ ...current, kondisi: event.target.value as AsetKondisi }))} options={ASET_KONDISI.map((value) => ({ value, label: value }))} /></Field>
      {message && <Alert tone="error">{message} Isian Anda tetap tersimpan.</Alert>}
    </form>
  </Dialog>
}

function LoanCard({ item, onPickup, onReturn, pickupLoading }: { item: Awaited<ReturnType<typeof fetchSemuaPeminjaman>>[number]; onPickup: () => void; onReturn: () => void; pickupLoading: boolean }) {
  const terlambat = item.status === 'dipinjam' && todayWIB() > item.tanggal_selesai
  return <Card className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><StatusBadge status={item.status} jenis="aset" /><SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />{terlambat && <Badge tone="red">Terlambat dikembalikan</Badge>}</div><h3 className="mt-2 break-words font-bold">{item.aset?.nama ?? 'Aset tidak ditemukan'} · {item.jumlah} unit</h3><p className="text-sm text-slate-700">{item.pemohon?.nama_lengkap ?? 'Pemohon'} · {item.kode_resi}</p><p className="mt-1 text-sm text-slate-600">{formatTanggal(item.tanggal_mulai)} – {formatTanggal(item.tanggal_selesai)}</p></div><div className="flex flex-wrap gap-2"><Link className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700" to={`/admin/aset/${item.id}`}>Buka detail</Link>{item.status === 'disetujui' && <Button type="button" loading={pickupLoading} onClick={onPickup}>Tandai Dipinjam</Button>}{item.status === 'dipinjam' && <Button type="button" variant="secondary" onClick={onReturn}>Tandai Dikembalikan</Button>}</div></Card>
}

function LoadingCards({ label }: { label: string }) {
  return <div className="grid gap-3 sm:grid-cols-2" aria-label={label} aria-busy="true"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
}

function DetailSkeleton() {
  return <div className="grid gap-4" aria-label="Memuat detail peminjaman" aria-busy="true"><Skeleton className="h-40" /><Skeleton className="h-56" /></div>
}

function Info({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return <div className={wide ? 'sm:col-span-2' : ''}><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{value}</p></div>
}
