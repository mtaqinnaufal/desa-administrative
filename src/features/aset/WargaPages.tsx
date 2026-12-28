import { SubmissionActions, SubmissionReview, SubmissionSteps } from '@/components/workflow/SubmissionSteps'
import { useState } from 'react'
import { AppIcon } from '@/components/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import type { Aset, KetersediaanAset, PeminjamanAset } from '@/types/domain'
import type { TimelineItem } from '@/components/workflow'
import { Alert, Badge, Button, Card, ConfirmDialog, Field, Input, Skeleton, Textarea } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader, SlaBadge, StatusBadge, Timeline } from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatTanggal, todayWIB } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { bisaBatalWarga, bisaRevisiWarga } from '@/lib/status'
import {
  auditKeTimeline,
  fetchAuditPeminjaman,
  fetchKatalogAktif,
  fetchKetersediaanAset,
  fetchPeminjamanDetail,
} from './data'

const pengajuanSchema = z.object({
  aset_id: z.string().uuid('Pilih aset yang valid.'),
  jumlah: z.number().int('Jumlah harus berupa bilangan bulat.').min(1, 'Jumlah minimal 1.'),
  tanggal_mulai: z.string().min(1, 'Tanggal mulai wajib diisi.'),
  tanggal_selesai: z.string().min(1, 'Tanggal selesai wajib diisi.'),
  keperluan: z.string().trim().min(10, 'Keperluan minimal 10 karakter.').max(500, 'Keperluan maksimal 500 karakter.'),
}).superRefine((value, context) => {
  const today = todayWIB()
  if (value.tanggal_mulai && value.tanggal_mulai < today) context.addIssue({ code: 'custom', path: ['tanggal_mulai'], message: 'Tanggal mulai tidak boleh sebelum hari ini (WIB).' })
  if (value.tanggal_selesai && value.tanggal_selesai < today) context.addIssue({ code: 'custom', path: ['tanggal_selesai'], message: 'Tanggal selesai tidak boleh sebelum hari ini (WIB).' })
  if (value.tanggal_mulai && value.tanggal_selesai && value.tanggal_selesai < value.tanggal_mulai) context.addIssue({ code: 'custom', path: ['tanggal_selesai'], message: 'Tanggal selesai harus sama atau setelah tanggal mulai.' })
})

type PengajuanValues = z.infer<typeof pengajuanSchema>
type FormErrors = Partial<Record<keyof PengajuanValues, string>>

export function AsetKatalogPage() {
  const query = useQuery({ queryKey: ['aset', 'katalog-aktif'], queryFn: fetchKatalogAktif })
  return <div className="grid gap-6">
    <PageHeader title="Katalog aset desa" description="Lihat aset yang dapat dipinjam dan kondisi terakhirnya." actions={<Link className="inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to="/app/aset/baru">Ajukan peminjaman</Link>} />
    {query.isPending ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Memuat katalog aset" aria-busy="true"><Skeleton className="h-56" /><Skeleton className="h-56" /></div>
      : query.isError ? <ErrorState title="Katalog aset belum dapat dimuat" message={extractErrorMessage(query.error)} onRetry={() => void query.refetch()} />
        : query.data.length === 0 ? <EmptyState icon={<AppIcon name="package" aria-hidden="true" className="size-6" />} title="Belum ada aset aktif" description="Aset yang tersedia untuk dipinjam akan muncul di sini." />
          : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{query.data.map((aset) => <AsetCard key={aset.id} aset={aset} />)}</div>}
  </div>
}

function AsetCard({ aset }: { aset: Aset }) {
  return <Card className="grid content-start gap-3 p-5">
    <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="break-words text-lg font-bold text-slate-950">{aset.nama}</h2><Badge tone={aset.stok_total > 0 ? 'green' : 'neutral'}>Stok {aset.stok_total}</Badge></div>
    <p className="text-sm font-medium text-teal-800">{aset.kategori}</p>
    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{aset.deskripsi}</p>
    <p className="text-sm text-slate-700">Kondisi: <span className="font-semibold">{aset.kondisi}</span></p>
    {aset.stok_total > 0 ? <Link className="mt-1 inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to={`/app/aset/baru?aset=${aset.id}`}>Pinjam aset</Link> : <p className="text-sm font-semibold text-slate-600">Belum tersedia untuk dipinjam</p>}
  </Card>
}

export function AsetNewPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  const [asetId, setAsetId] = useState(searchParams.get('aset') ?? '')
  const [jumlah, setJumlah] = useState('1')
  const [mulai, setMulai] = useState('')
  const [selesai, setSelesai] = useState('')
  const [keperluan, setKeperluan] = useState('')
  const [tanggalError, setTanggalError] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [errorsLive, setErrorsLive] = useState(false)
  const clearError = (field: keyof PengajuanValues) =>
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  const [availabilityError, setAvailabilityError] = useState('')
  const [formError, setFormError] = useState('')
  const asetQuery = useQuery({ queryKey: ['aset', 'katalog-aktif'], queryFn: fetchKatalogAktif })
  const asetTerpilih = asetQuery.data?.find((item) => item.id === asetId)
  const availabilityQuery = useQuery({
    queryKey: ['aset', 'ketersediaan', asetId, mulai, selesai],
    queryFn: () => fetchKetersediaanAset(asetId, mulai, selesai),
    enabled: Boolean(asetId && mulai && selesai && selesai >= mulai && mulai >= todayWIB()),
    staleTime: 0,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
  const refreshAvailability = async () => {
    if (!asetId || !mulai || !selesai || selesai < mulai || mulai < todayWIB()) return undefined
    return fetchKetersediaanAset(asetId, mulai, selesai)
  }

  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = pengajuanSchema.safeParse({
        aset_id: asetId,
        jumlah: Number(jumlah),
        tanggal_mulai: mulai,
        tanggal_selesai: selesai,
        keperluan,
      })
      if (!parsed.success) {
        const next: FormErrors = {}
        for (const issue of parsed.error.issues) {
          const key = issue.path[0] as keyof PengajuanValues
          next[key] ??= issue.message
        }
        const dateIssue = parsed.error.issues.find(
          (issue) => issue.path[0] === 'tanggal_selesai' && issue.message.includes('setelah'),
        )
        setTanggalError(dateIssue?.message ?? '')
        setErrors(next)
        setErrorsLive(true)
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
        throw new Error(parsed.error.issues[0]?.message ?? 'Periksa kembali isian Anda.')
      }
      setErrors({})
      setErrorsLive(false)
      setFormError('')
      setAvailabilityError('')
      let availability: KetersediaanAset | undefined
      try {
        availability = await refreshAvailability()
      } catch (error) {
        throw new Error(`${extractErrorMessage(error)} Ketersediaan belum terverifikasi; pengajuan tidak dikirim.`)
      }
      if (!availability)
        throw new Error('Ketersediaan aset belum terverifikasi. Tunggu hingga pengecekan selesai atau coba lagi.')
      queryClient.setQueryData(['aset', 'ketersediaan', asetId, mulai, selesai], availability)
      if (!availability.aktif) throw new Error('Aset sudah nonaktif dan tidak dapat dipinjam.')
      if (parsed.data.jumlah > availability.tersedia) {
        const error = new Error(
          `STOK_TIDAK_CUKUP|Stok tersedia untuk tanggal tersebut hanya ${availability.tersedia} unit.`,
        )
        setAvailabilityError(extractErrorMessage(error))
        throw error
      }
      if (!asetQuery.data?.some((value) => value.id === parsed.data.aset_id && value.aktif))
        throw new Error('Aset sudah nonaktif atau tidak dapat ditemukan.')
      setAvailabilityError('')
      const { data, error } = await supabase.rpc('ajukan_peminjaman', {
        p_aset_id: parsed.data.aset_id,
        p_data: {
          jumlah: parsed.data.jumlah,
          tanggal_mulai: parsed.data.tanggal_mulai,
          tanggal_selesai: parsed.data.tanggal_selesai,
          keperluan: parsed.data.keperluan,
        },
      })
      if (error) throw error
      return data as { id: string; kode_resi: string }
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['aset'] })
      navigate(`/app/aset/${data.id}`)
    },
    onError: (error) => {
      const message = extractErrorMessage(error)
      setFormError(message)
      toast.error(message)
    },
  })

  const validDateRange = Boolean(asetId && mulai && selesai && mulai >= todayWIB() && selesai >= mulai)
  const amount = Number(jumlah)
  const availability = availabilityQuery.data as KetersediaanAset | undefined
  const stockBlocked =
    !availability ||
    availabilityQuery.isError ||
    availabilityQuery.isFetching ||
    !availability.aktif ||
    amount < 1 ||
    amount > availability.tersedia

  const advance = () => {
    if (step === 2) {
      mutation.mutate()
      return
    }
    const parsed = pengajuanSchema.safeParse({
      aset_id: asetId,
      jumlah: amount,
      tanggal_mulai: mulai,
      tanggal_selesai: selesai,
      keperluan,
    })
    const next: FormErrors = {}
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof PengajuanValues
        if ((key === 'jumlah' || key === 'keperluan') === (step === 1)) next[key] ??= issue.message
      }
    }
    if (step === 1 && availability && amount > availability.tersedia)
      next.jumlah = `Tersedia ${availability.tersedia} unit.`
    setErrors(next)
    setErrorsLive(true)
    if (Object.keys(next).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    if (
      !availability ||
      availabilityQuery.isFetching ||
      availabilityQuery.isError ||
      !availability.aktif ||
      availability.tersedia < 1
    ) {
      document.getElementById('availability')?.focus()
      return
    }
    setStep(step + 1)
  }

  return (
    <div className="submission grid gap-6">
      <PageHeader
        title="Ajukan peminjaman aset"
        description="Pilih aset dan rentang tanggal. Ketersediaan akan diperiksa langsung dari sistem."
        backTo="/app/aset"
      />
      <Card className="p-5 sm:p-7">
        <form
          className="grid gap-5"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!mutation.isPending) advance()
          }}
        >
          <SubmissionSteps step={step} labels={['Aset & tanggal', 'Keperluan', 'Periksa']} />
          {errorsLive && Object.keys(errors).length > 0 && (
            <Alert tone="error" title="Periksa isian berikut" aria-live="assertive">
              {Object.entries(errors).map(([field, message]) => (
                <span key={field} className="block">
                  {message}
                </span>
              ))}
            </Alert>
          )}
          {step === 0 && (
            <>
              <Field label="Aset" required error={errors.aset_id}>
                <select
                  value={asetId}
                  onChange={(event) => {
                    setAsetId(event.target.value)
                    clearError('aset_id')
                  }}
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                  aria-invalid={Boolean(errors.aset_id) || undefined}
                >
                  <option value="">Pilih aset</option>
                  {(asetQuery.data ?? [])
                    .filter((item) => item.aktif && item.stok_total > 0)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nama} · {item.kategori} · stok total {item.stok_total}
                      </option>
                    ))}
                </select>
              </Field>
              {asetQuery.isError && (
                <ErrorState
                  title="Pilihan aset belum dapat dimuat"
                  message={extractErrorMessage(asetQuery.error)}
                  onRetry={() => void asetQuery.refetch()}
                />
              )}
              {!asetQuery.isPending && !asetQuery.isError && asetQuery.data.length === 0 && (
                <EmptyState
                  title="Belum ada pilihan aset"
                  description="Tidak ada aset aktif dengan stok yang dapat dipinjam."
                />
              )}
              {asetTerpilih && (
                <p className="text-sm text-slate-600">
                  Kondisi: {asetTerpilih.kondisi} · {asetTerpilih.deskripsi}
                </p>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Tanggal mulai"
                  required
                  error={errors.tanggal_mulai}
                  hint="Tanggal hari ini atau setelahnya (WIB)."
                >
                  <Input
                    type="date"
                    min={todayWIB()}
                    value={mulai}
                    onChange={(event) => {
                      setMulai(event.target.value)
                      clearError('tanggal_mulai')
                      setTanggalError('')
                    }}
                  />
                </Field>
                <Field label="Tanggal selesai" required error={errors.tanggal_selesai}>
                  <Input
                    type="date"
                    min={mulai || todayWIB()}
                    value={selesai}
                    onChange={(event) => {
                      setSelesai(event.target.value)
                      clearError('tanggal_selesai')
                      setTanggalError('')
                    }}
                  />
                </Field>
              </div>
              {tanggalError && <Alert tone="error">{tanggalError}</Alert>}
              {asetId && mulai && selesai && selesai < mulai && (
                <Alert tone="error">Tanggal selesai harus sama atau setelah tanggal mulai.</Alert>
              )}
            </>
          )}
          {step === 1 && (
            <>
              <Field
                label="Jumlah unit"
                required
                error={errors.jumlah}
                hint={
                  asetTerpilih
                    ? `Pilih 1–${asetTerpilih.stok_total} unit (stok total); batas aktual mengikuti ketersediaan tanggal.`
                    : 'Pilih aset terlebih dahulu.'
                }
              >
                <Input
                  type="number"
                  min={1}
                  max={asetTerpilih?.stok_total ?? undefined}
                  step={1}
                  value={jumlah}
                  onChange={(event) => {
                    setJumlah(event.target.value)
                    clearError('jumlah')
                  }}
                />
              </Field>
              <Field
                label="Keperluan"
                required
                error={errors.keperluan}
                hint={`${keperluan.trim().length}/500 karakter; minimal 10 karakter.`}
              >
                <Textarea
                  rows={4}
                  maxLength={500}
                  value={keperluan}
                  onChange={(event) => {
                    setKeperluan(event.target.value)
                    clearError('keperluan')
                  }}
                  placeholder="Jelaskan kegiatan atau keperluan peminjaman."
                />
              </Field>
            </>
          )}
          {step === 2 && (
            <SubmissionReview
              fields={{
                Aset: asetTerpilih?.nama ?? '',
                Periode: mulai + ' sampai ' + selesai,
                'Jumlah unit': jumlah,
                Keperluan: keperluan,
              }}
            />
          )}
          {validDateRange && (
            <div id="availability" tabIndex={-1} aria-live="polite">
              <AvailabilityPanel query={availabilityQuery} />
              {availability?.aktif && availability.tersedia < 1 && (
                <Alert tone="warning">Stok habis untuk periode tersebut. Pilih tanggal atau aset lain.</Alert>
              )}
            </div>
          )}
          {availabilityError && <Alert tone="error">{availabilityError}</Alert>}
          {step === 2 && availability && amount > availability.tersedia && (
            <Alert tone="warning">Stok berubah. Kembali dan sesuaikan jumlah unit.</Alert>
          )}
          {formError && (
            <Alert tone="error" title="Pengajuan belum terkirim">
              {formError} Isian Anda tetap tersimpan agar bisa dicoba lagi.
            </Alert>
          )}
          <SubmissionActions
            step={step}
            busy={mutation.isPending}
            label="Kirim pengajuan"
            disabled={step === 2 && (!validDateRange || stockBlocked)}
            back={() => {
              setStep(step - 1)
              setFormError('')
              setErrors({})
              setAvailabilityError('')
            }}
          />
        </form>
      </Card>
    </div>
  )
}

function AvailabilityPanel({ query }: { query: ReturnType<typeof useQuery<KetersediaanAset, Error>> }) {
  if (query.isPending || query.isFetching) return <div aria-live="polite" className="rounded-xl border border-slate-200 p-4"><p className="text-sm font-semibold">Memeriksa ketersediaan real-time…</p><Skeleton className="mt-2 h-5 w-48" /></div>
  if (query.isError) return <ErrorState title="Ketersediaan belum dapat diperiksa" message={`${extractErrorMessage(query.error)} Pengajuan tidak dapat dikirim sebelum stok terverifikasi.`} onRetry={() => void query.refetch()} />
  const value = query.data
  if (!value) return null
  if (!value.aktif) return <Alert tone="warning" title="Aset tidak aktif">Aset ini tidak dapat dipinjam saat ini.</Alert>
  return <Alert tone="info" title="Ketersediaan real-time"><div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4"><span>Stok total: <strong>{value.stok_total}</strong></span><span>Terpakai: <strong>{value.terpakai}</strong></span><span>Tersedia: <strong>{value.tersedia}</strong></span><span>Status: <strong>Aktif</strong></span></div></Alert>
}

export function AsetDetailPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['aset', 'peminjaman', id], queryFn: () => fetchPeminjamanDetail(id), enabled: Boolean(id) })
  const audit = useQuery({ queryKey: ['aset', 'peminjaman', id, 'audit'], queryFn: () => fetchAuditPeminjaman(id), enabled: Boolean(id && query.data) })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const cancelMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('batalkan_pengajuan', { p_jenis: 'aset', p_id: id })
      if (error) throw error
    },
    onSuccess: async () => { toast.success('Pengajuan peminjaman berhasil dibatalkan.'); await queryClient.invalidateQueries({ queryKey: ['aset'] }) },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
  if (query.isPending) return <DetailSkeleton />
  if (query.isError || !query.data) return <ErrorState title="Detail peminjaman belum dapat dimuat" message={query.isError ? extractErrorMessage(query.error) : 'Data tidak ditemukan atau Anda tidak memiliki akses.'} onRetry={() => void query.refetch()} />
  const item = query.data
  const timeline: TimelineItem[] = audit.data ? auditKeTimeline(audit.data) : []
  return <div className="grid gap-6">
    <PageHeader title={`Peminjaman ${item.kode_resi}`} description="Pantau status, catatan petugas, dan siklus pengembalian aset." backTo="/app/aset" actions={<div className="flex flex-wrap gap-2">{bisaRevisiWarga(item.status) && <Link className="inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to={`/app/aset/${id}/revisi`}>Kirim revisi</Link>}{bisaBatalWarga(item.status) && <Button type="button" variant="danger" onClick={() => setConfirmOpen(true)}>Batalkan pengajuan</Button>}</div>} />
    <div className="flex flex-wrap gap-2"><StatusBadge status={item.status} jenis="aset" /><SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} /></div>
    <Card className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7">
      <h2 className="text-lg font-bold sm:col-span-2">Detail peminjaman</h2>
      <Info label="Kode resi" value={item.kode_resi} /><Info label="Jumlah" value={`${item.jumlah} unit`} />
      <Info label="Tanggal mulai" value={formatTanggal(item.tanggal_mulai)} /><Info label="Tanggal selesai" value={formatTanggal(item.tanggal_selesai)} />
      <Info label="Keperluan" value={item.keperluan} wide />
      <Info label="Tanggal ambil aktual" value={item.tanggal_ambil ? formatTanggal(item.tanggal_ambil) : 'Belum ditandai'} />
      <Info label="Tanggal kembali aktual" value={item.tanggal_kembali ? formatTanggal(item.tanggal_kembali) : 'Belum dikembalikan'} />
      {item.catatan_kondisi_kembali && <Info label="Catatan kondisi saat kembali" value={item.catatan_kondisi_kembali} wide />}
      {item.aset && <div className="mt-2 rounded-xl bg-slate-50 p-4 sm:col-span-2"><h3 className="font-semibold">Aset: {item.aset.nama}</h3><p className="mt-1 text-sm text-slate-700">{item.aset.kategori} · kondisi {item.aset.kondisi} · stok {item.aset.stok_total}</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{item.aset.deskripsi}</p>{!item.aset.aktif && <p className="mt-2 font-semibold text-amber-900">Aset saat ini nonaktif.</p>}</div>}
    </Card>
    {bisaRevisiWarga(item.status) && <RevisiPeminjaman key={`${item.id}-${item.updated_at}`} item={item} onSuccess={async () => { await queryClient.invalidateQueries({ queryKey: ['aset'] }) }} />}
    <Card className="grid gap-4 p-5 sm:p-7"><h2 className="text-lg font-bold">Linimasa pengajuan</h2>{audit.isPending ? <DetailSkeleton /> : audit.isError ? <ErrorState title="Linimasa belum dapat dimuat" message={extractErrorMessage(audit.error)} onRetry={() => void audit.refetch()} /> : <Timeline items={timeline} />}</Card>
    <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} title="Batalkan pengajuan peminjaman?" description="Pengajuan yang dibatalkan tidak dapat diproses kembali." confirmLabel="Ya, batalkan" variant="danger" loading={cancelMutation.isPending} onConfirm={async () => { await cancelMutation.mutateAsync(); setConfirmOpen(false) }} />
  </div>
}

function RevisiPeminjaman({ item, onSuccess }: { item: PeminjamanAset; onSuccess: () => Promise<void> }) {
  const [jumlah, setJumlah] = useState(String(item.jumlah))
  const [mulai, setMulai] = useState(item.tanggal_mulai)
  const [selesai, setSelesai] = useState(item.tanggal_selesai)
  const [keperluan, setKeperluan] = useState(item.keperluan)
  const [tanggalError, setTanggalError] = useState('')
  const [message, setMessage] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({})
  const queryClient = useQueryClient()
  const asetQuery = useQuery({ queryKey: ['aset', 'katalog-aktif'], queryFn: fetchKatalogAktif })
  const availabilityQuery = useQuery({ queryKey: ['aset', 'ketersediaan', item.aset_id, mulai, selesai], queryFn: () => fetchKetersediaanAset(item.aset_id, mulai, selesai), enabled: Boolean(mulai && selesai && selesai >= mulai && mulai >= todayWIB()), staleTime: 0, refetchInterval: 30_000, refetchOnWindowFocus: true })
  const availabilityReady = availabilityQuery.data && !availabilityQuery.isError && !availabilityQuery.isFetching && Boolean(asetQuery.data?.some((value) => value.id === item.aset_id && value.aktif))
  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = pengajuanSchema.safeParse({ aset_id: item.aset_id, jumlah: Number(jumlah), tanggal_mulai: mulai, tanggal_selesai: selesai, keperluan })
      if (!parsed.success) {
        const next: FormErrors = {}
        for (const issue of parsed.error.issues) { const key = issue.path[0] as keyof PengajuanValues; next[key] ??= issue.message }
        const dateIssue = parsed.error.issues.find((issue) => issue.path[0] === 'tanggal_selesai' && issue.message.includes('setelah'))
        setTanggalError(dateIssue?.message ?? '')
        setFieldErrors(next); requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
        throw new Error(parsed.error.issues[0]?.message ?? 'Periksa kembali isian revisi.')
      }
      setFieldErrors({}); setTanggalError(''); setMessage(''); setAvailabilityError('')
      let availability: KetersediaanAset
      try {
        availability = await fetchKetersediaanAset(item.aset_id, parsed.data.tanggal_mulai, parsed.data.tanggal_selesai)
      } catch (error) {
        throw new Error(`${extractErrorMessage(error)} Ketersediaan belum terverifikasi; revisi tidak dikirim.`)
      }
      queryClient.setQueryData(['aset', 'ketersediaan', item.aset_id, parsed.data.tanggal_mulai, parsed.data.tanggal_selesai], availability)
      if (!availability.aktif) throw new Error('Aset sudah nonaktif dan tidak dapat dipinjam.')
      if (parsed.data.jumlah > availability.tersedia) {
        const error = new Error(`STOK_TIDAK_CUKUP|Stok tersedia untuk tanggal tersebut hanya ${availability.tersedia} unit.`)
        setAvailabilityError(extractErrorMessage(error))
        throw error
      }
      if (!asetQuery.data?.some((value) => value.id === item.aset_id && value.aktif)) throw new Error('Aset sudah nonaktif atau tidak dapat ditemukan. Revisi tidak bisa dikirim melalui katalog saat ini.')
      setAvailabilityError('')
      const { error } = await supabase.rpc('kirim_revisi', { p_jenis: 'aset', p_id: item.id, p_data: { jumlah: parsed.data.jumlah, tanggal_mulai: parsed.data.tanggal_mulai, tanggal_selesai: parsed.data.tanggal_selesai, keperluan: parsed.data.keperluan } })
      if (error) throw error
    },
    onSuccess: async () => { toast.success('Revisi peminjaman berhasil dikirim.'); setMessage(''); setAvailabilityError(''); await onSuccess(); await queryClient.invalidateQueries({ queryKey: ['aset', 'peminjaman', item.id, 'audit'] }) },
    onError: (error) => { const text = extractErrorMessage(error); setMessage(text); toast.error(text) },
  })
  const aset = asetQuery.data?.find((value) => value.id === item.aset_id)
  return <Card className="p-5 sm:p-7"><h2 className="text-lg font-bold">Kirim revisi</h2><p className="mt-1 text-sm text-slate-600">Perbaiki data sesuai catatan petugas. Ketersediaan akan diperiksa kembali.</p><form className="mt-5 grid gap-5" noValidate onSubmit={(event) => { event.preventDefault(); mutation.mutate() }}>
    <Field label="Aset" hint={aset ? `${aset.nama} · stok total ${aset.stok_total}` : 'Aset tidak tersedia di katalog aktif; perubahan tanggal/jumlah tetap dapat dikirim untuk ditinjau petugas.'}><Input value={aset?.nama ?? item.aset_id} readOnly /></Field>
    <div className="grid gap-5 sm:grid-cols-2"><Field label="Tanggal mulai" required error={fieldErrors.tanggal_mulai}><Input type="date" min={todayWIB()} value={mulai} onChange={(event) => { setMulai(event.target.value); setTanggalError('') }} /></Field><Field label="Tanggal selesai" required error={fieldErrors.tanggal_selesai}><Input type="date" min={mulai || todayWIB()} value={selesai} onChange={(event) => { setSelesai(event.target.value); setTanggalError('') }} /></Field></div>
    {tanggalError && <Alert tone="error">{tanggalError}</Alert>}
    {mulai && selesai && selesai >= mulai && <AvailabilityPanel query={availabilityQuery} />}
    {mulai && selesai && selesai < mulai && <Alert tone="error">Tanggal selesai harus sama atau setelah tanggal mulai.</Alert>}
    <Field label="Jumlah unit" required error={fieldErrors.jumlah}><Input type="number" min={1} max={aset?.stok_total ?? undefined} step={1} value={jumlah} onChange={(event) => setJumlah(event.target.value)} /></Field>
    <Field label="Keperluan" required error={fieldErrors.keperluan}><Textarea rows={4} maxLength={500} value={keperluan} onChange={(event) => setKeperluan(event.target.value)} /></Field>
    {availabilityError && <Alert tone="error" title="Stok tidak mencukupi">{availabilityError}</Alert>}
    {message && <Alert tone="error" title="Revisi belum terkirim">{message} Isian Anda tetap tersimpan.</Alert>}
    <Button type="submit" loading={mutation.isPending} disabled={!availabilityReady || Boolean(availabilityQuery.data && (!availabilityQuery.data.aktif || Number(jumlah) > availabilityQuery.data.tersedia))}>Kirim revisi</Button>
  </form></Card>
}

function Info({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return <div className={wide ? 'sm:col-span-2' : ''}><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{value}</p></div>
}

function DetailSkeleton() {
  return <div className="grid gap-4" aria-label="Memuat detail peminjaman" aria-busy="true"><Skeleton className="h-40" /><Skeleton className="h-56" /></div>
}
