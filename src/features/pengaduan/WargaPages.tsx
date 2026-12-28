import { SubmissionActions, SubmissionReview, SubmissionSteps } from '@/components/workflow/SubmissionSteps'
import { useEffect, useRef, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import type { Pengaduan, PengaduanKategori } from '@/types/domain'
import type { TimelineItem } from '@/components/workflow'
import { Alert, Button, Card, ConfirmDialog, Field, Input, Select, Textarea } from '@/components/ui'
import { PageHeader, SlaBadge, StatusBadge, Timeline } from '@/components/workflow'
import { useAuth } from '@/lib/auth'
import { extractErrorMessage } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import { bisaBatalWarga, bisaRevisiWarga } from '@/lib/status'
import { ambilAuditPengaduan, ambilPengaduan, auditKeTimeline, PENGADUAN_KATEGORI } from './data'
import { PengaduanCard, PengaduanEmpty, PengaduanError, PengaduanLoading } from './components'

const MAX_FOTO = 2 * 1024 * 1024
const FOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const schema = z.object({
  kategori: z.enum(PENGADUAN_KATEGORI),
  judul: z.string().trim().min(5, 'Judul minimal 5 karakter.').max(100, 'Judul maksimal 100 karakter.'),
  deskripsi: z.string().trim().min(20, 'Deskripsi minimal 20 karakter.').max(2000, 'Deskripsi maksimal 2.000 karakter.'),
  patokan_lokasi: z.string().trim().max(200, 'Patokan lokasi maksimal 200 karakter.'),
})
type FormValues = z.infer<typeof schema>

function cekFoto(file: File): string | null {
  if (!FOTO_TYPES.includes(file.type)) return 'Foto harus berformat JPG, PNG, atau WebP.'
  if (file.size > MAX_FOTO) return 'Ukuran foto maksimal 2 MB.'
  return null
}

function extensionFoto(file: File) {
  return file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp'
}

function FotoPratinjau({ file, alt }: { file: File | null; alt: string }) {
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null)
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const frame = requestAnimationFrame(() => setPreview({ file, url }))
    return () => { cancelAnimationFrame(frame); URL.revokeObjectURL(url) }
  }, [file])
  if (!file || preview?.file !== file) return null
  return <img src={preview.url} alt={alt} className="max-h-72 w-fit max-w-full rounded-xl border border-slate-200 object-contain" />
}

export function PengaduanListPage() {
  const query = useQuery({ queryKey: ['pengaduan', 'warga'], queryFn: async () => {
    const { data, error } = await supabase.from('pengaduan').select('*').order('created_at', { ascending: false })
    if (error) throw error
    return data as Pengaduan[]
  } })
  return <div className="grid gap-6">
    <PageHeader title="Pengaduan saya" description="Pantau tanggapan dan tindak lanjut pengaduan Anda." actions={<Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to="/app/pengaduan/baru"><AppIcon name="image-plus" aria-hidden="true" className="size-4" />Buat pengaduan</Link>} />
    {query.isPending ? <PengaduanLoading /> : query.isError ? <PengaduanError onRetry={() => void query.refetch()} /> : query.data.length === 0 ? <PengaduanEmpty /> : <div className="grid gap-4">{query.data.map((item) => <PengaduanCard key={item.id} item={item} />)}</div>}
  </div>
}

export function PengaduanNewPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState<FormValues>({
    kategori: 'Infrastruktur',
    judul: '',
    deskripsi: '',
    patokan_lokasi: '',
  })
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoError, setFotoError] = useState('')
  const [formError, setFormError] = useState('')
  const [formErrorsLive, setFormErrorsLive] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({})
  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse(values)
      if (!parsed.success) {
        const next: typeof errors = {}
        for (const issue of parsed.error.issues) {
          const key = issue.path[0] as keyof FormValues
          next[key] ??= issue.message
        }
        setErrors(next)
        setFormErrorsLive(true)
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
        throw new Error('Periksa isian yang ditandai sebelum mengirim.')
      }
      setErrors({})
      setFormError('')
      setFormErrorsLive(false)
      let path: string | null = null
      if (foto) {
        const invalid = cekFoto(foto)
        if (invalid) {
          setFotoError(invalid)
          throw new Error(invalid)
        }
        if (!session?.user.id) throw new Error('Sesi masuk tidak ditemukan. Silakan masuk kembali.')
        path = `${session.user.id}/${crypto.randomUUID()}.${extensionFoto(foto)}`
        const { error } = await supabase.storage
          .from('pengaduan-foto')
          .upload(path, foto, { contentType: foto.type, upsert: false })
        if (error) throw error
      }
      const { data, error } = await supabase.rpc('ajukan_pengaduan', {
        p_data: {
          ...parsed.data,
          patokan_lokasi: parsed.data.patokan_lokasi || null,
          ...(path ? { foto_path: path } : {}),
        },
      })
      if (error) {
        if (path) {
          const { error: removeError } = await supabase.storage.from('pengaduan-foto').remove([path])
          if (removeError) console.error('Pembersihan foto setelah pengajuan gagal.', removeError.message)
        }
        throw error
      }
      return data as { id: string; kode_resi: string }
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['pengaduan'] })
      navigate(`/app/pengaduan/${data.id}`)
    },
    onError: (error) => {
      const message = extractErrorMessage(error)
      setFormError(message)
      toast.error(message)
    },
  })

  const setValue = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    if (errors[key])
      setErrors((current) => {
        const next = { ...current }
        delete next[key]
        return next
      })
  }
  const pickFile = (file?: File) => {
    if (!file) return
    const invalid = cekFoto(file)
    setFotoError(invalid ?? '')
    if (invalid) {
      setFoto(null)
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    setFoto(file)
  }

  const advance = () => {
    if (step === 2) {
      mutation.mutate()
      return
    }
    const parsed = schema.safeParse(values)
    if (!parsed.success) {
      const next: typeof errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormValues
        if ((key === 'patokan_lokasi') === (step === 1)) next[key] ??= issue.message
      }
      if (Object.keys(next).length) {
        setErrors(next)
        setFormErrorsLive(true)
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
        return
      }
    }
    if (step === 1 && fotoError) return
    setErrors({})
    setStep(step + 1)
  }

  return (
    <div className="submission grid gap-6">
      <PageHeader
        title="Buat pengaduan"
        description="Ceritakan masalah yang perlu ditindaklanjuti oleh perangkat desa."
        backTo="/app/pengaduan"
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
          <SubmissionSteps step={step} labels={['Laporan', 'Lokasi & foto', 'Periksa']} />
          {formErrorsLive && Object.keys(errors).length > 0 && (
            <Alert role="alert" aria-live="assertive" tone="error" title="Periksa isian berikut">
              {Object.entries(errors).map(([field, message]) => (
                <span key={field} className="block">
                  {message}
                </span>
              ))}
            </Alert>
          )}
          {step === 0 && (
            <>
              <Field label="Kategori" required error={errors.kategori}>
                <Select
                  value={values.kategori}
                  options={PENGADUAN_KATEGORI.map((value) => ({ value, label: value }))}
                  onChange={(event) => setValue('kategori', event.target.value as PengaduanKategori)}
                />
              </Field>
              <Field label="Judul" required error={errors.judul} hint={`${values.judul.length}/100 karakter`}>
                <Input
                  value={values.judul}
                  maxLength={100}
                  onChange={(event) => setValue('judul', event.target.value)}
                />
              </Field>
              <Field
                label="Deskripsi"
                required
                error={errors.deskripsi}
                hint={`${values.deskripsi.length}/2.000 karakter`}
              >
                <Textarea
                  value={values.deskripsi}
                  rows={6}
                  maxLength={2000}
                  onChange={(event) => setValue('deskripsi', event.target.value)}
                />
              </Field>
            </>
          )}
          {step === 1 && (
            <>
              <Field label="Patokan lokasi" error={errors.patokan_lokasi} hint="Opsional, maksimal 200 karakter.">
                <Input
                  value={values.patokan_lokasi}
                  maxLength={200}
                  onChange={(event) => setValue('patokan_lokasi', event.target.value)}
                  placeholder="Contoh: dekat jembatan RT 001"
                />
              </Field>
              <div className="grid gap-2">
                <span className="text-sm font-semibold text-slate-800">Foto (opsional)</span>
                <input
                  ref={fileRef}
                  className="hidden"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Pilih foto pengaduan"
                  onChange={(event) => pickFile(event.target.files?.[0])}
                />
                <FotoPratinjau file={foto} alt="Pratinjau foto pengaduan" />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                    <AppIcon name="image-plus" aria-hidden="true" className="size-4" />
                    {foto ? 'Ganti foto' : 'Pilih foto'}
                  </Button>
                  {(foto || fotoError) && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setFoto(null)
                        setFotoError('')
                        if (fileRef.current) fileRef.current.value = ''
                      }}
                    >
                      <AppIcon name="trash" aria-hidden="true" className="size-4" />
                      Hapus foto
                    </Button>
                  )}
                </div>
                <p className="text-sm text-slate-600">JPG, PNG, atau WebP. Ukuran maksimal 2 MB.</p>
                {fotoError && (
                  <p className="text-sm font-medium text-red-700" role="alert">
                    {fotoError}
                  </p>
                )}
              </div>
            </>
          )}
          {step === 2 && (
            <SubmissionReview
              fields={{
                Kategori: values.kategori,
                Judul: values.judul,
                Deskripsi: values.deskripsi,
                'Patokan lokasi': values.patokan_lokasi,
                Foto: foto?.name ?? 'Tanpa foto',
              }}
            />
          )}
          {formError && (
            <Alert tone="error" title="Pengaduan belum terkirim">
              {formError} Isian Anda tetap tersimpan agar bisa dicoba lagi.
            </Alert>
          )}
          <SubmissionActions
            step={step}
            busy={mutation.isPending}
            label="Kirim pengaduan"
            back={() => {
              setStep(step - 1)
              setFormError('')
              setErrors({})
            }}
          />
        </form>
      </Card>
    </div>
  )
}

function FotoPengaduan({ path }: { path: string | null }) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let active = true
    if (!path) return () => { active = false }
    void supabase.storage.from('pengaduan-foto').createSignedUrl(path, 300).then(({ data, error: signedError }) => {
      if (!active) return
      if (signedError || !data?.signedUrl) setError(true)
      else setUrl(data.signedUrl)
    })
    return () => { active = false }
  }, [path])
  if (!path) return <p className="text-sm text-slate-600">Tidak ada foto terlampir.</p>
  if (error) return <Alert tone="warning">Foto tidak dapat dimuat. Silakan coba muat ulang halaman.</Alert>
  if (!url) return <div className="h-40 animate-pulse rounded-xl bg-slate-100" aria-label="Memuat foto" />
  return <img src={url} alt="Foto bukti pengaduan" className="max-h-[32rem] max-w-full rounded-xl border border-slate-200 object-contain" />
}

export function PengaduanDetailPage({ admin = false, forceRevisi = false }: { admin?: boolean; forceRevisi?: boolean }) {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['pengaduan', id], queryFn: () => ambilPengaduan(id), enabled: Boolean(id) })
  const audit = useQuery({ queryKey: ['pengaduan', id, 'audit'], queryFn: () => ambilAuditPengaduan(id), enabled: Boolean(id && query.data) })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const cancelMutation = useMutation({ mutationFn: async () => {
    const { error } = await supabase.rpc('batalkan_pengajuan', { p_jenis: 'pengaduan', p_id: id })
    if (error) throw error
  }, onSuccess: async () => { toast.success('Pengaduan berhasil dibatalkan.'); await queryClient.invalidateQueries({ queryKey: ['pengaduan', id] }); await queryClient.invalidateQueries({ queryKey: ['pengaduan', 'warga'] }) }, onError: (error) => toast.error(extractErrorMessage(error)) })
  if (query.isPending) return <PengaduanLoading />
  if (query.isError || !query.data) return <PengaduanError onRetry={() => void query.refetch()} />
  const item = query.data
  const timeline: TimelineItem[] = audit.data ? auditKeTimeline(audit.data) : []
  const canRevise = !admin && bisaRevisiWarga(item.status)
  const showRevisi = canRevise && forceRevisi
  return <div className="grid gap-6">
    <PageHeader title={admin ? `Pengaduan ${item.kode_resi}` : item.judul} description={admin ? 'Detail pengaduan warga dan tanggapan berjenjang.' : `Kode resi: ${item.kode_resi}`} backTo={admin ? '/pusat/pengaduan' : '/app/pengaduan'} actions={!admin && <div className="flex flex-wrap gap-2">{canRevise && <Link className="inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800" to={`/app/pengaduan/${id}/revisi`}>Kirim revisi</Link>}{bisaBatalWarga(item.status) && <Button variant="danger" onClick={() => setConfirmOpen(true)}>Batalkan pengaduan</Button>}</div>} />
    <div className="flex flex-wrap gap-2"><StatusBadge status={item.status} jenis="pengaduan" /><SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} /></div>
    {admin && query.data.pemohon && <Card className="grid gap-2 p-5"><h2 className="text-lg font-bold">Data pemohon</h2><p>{query.data.pemohon.nama_lengkap}</p><p className="text-sm text-slate-700">{query.data.pemohon.alamat} · {query.data.pemohon.rt?.kode ?? '—'} / {query.data.pemohon.rw?.kode ?? '—'}</p><p className="text-sm text-slate-700">NIK: {query.data.pemohon.nik}</p></Card>}
    <Card className="grid gap-4 p-5 sm:p-7"><div className="flex flex-wrap gap-2"><span className="rounded-md bg-slate-100 px-3 py-1 text-sm">{item.kategori}</span>{item.patokan_lokasi && <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-3 py-1 text-sm"><AppIcon name="map-pin" aria-hidden="true" className="size-4" />{item.patokan_lokasi}</span>}</div><h2 className="text-xl font-bold">{item.judul}</h2><p className="whitespace-pre-wrap break-words text-slate-700">{item.deskripsi}</p><FotoPengaduan path={item.foto_path} /></Card>
    <Card className="grid gap-4 p-5 sm:p-7"><h2 className="text-lg font-bold">Linimasa & tanggapan</h2>{audit.isPending ? <PengaduanLoading /> : audit.isError ? <PengaduanError onRetry={() => void audit.refetch()} /> : <Timeline items={timeline} />}</Card>
    {!admin && showRevisi && <RevisiForm key={`${item.id}-${item.updated_at}`} item={item} onSuccess={async () => { await queryClient.invalidateQueries({ queryKey: ['pengaduan', id] }); await queryClient.invalidateQueries({ queryKey: ['pengaduan', id, 'audit'] }) }} />}
    <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} title="Batalkan pengaduan?" description="Pengaduan yang dibatalkan tidak dapat diproses kembali." confirmLabel="Ya, batalkan" variant="danger" loading={cancelMutation.isPending} onConfirm={async () => { await cancelMutation.mutateAsync(); setConfirmOpen(false) }} />
  </div>
}

function RevisiForm({ item, onSuccess }: { item: Pengaduan; onSuccess: () => Promise<void> }) {
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [judul, setJudul] = useState(item.judul)
  const [deskripsi, setDeskripsi] = useState(item.deskripsi)
  const [lokasi, setLokasi] = useState(item.patokan_lokasi ?? '')
  const [kategori, setKategori] = useState<PengaduanKategori>(item.kategori)
  const [foto, setFoto] = useState<File | null>(null)
  const [hapusFoto, setHapusFoto] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [fotoError, setFotoError] = useState('')
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormValues, string>>>({})
  const [formErrorsLive, setFormErrorsLive] = useState(false)
  const mutation = useMutation({ mutationFn: async () => {
    const parsed = schema.safeParse({ kategori, judul, deskripsi, patokan_lokasi: lokasi })
    if (!parsed.success) {
      const next: typeof formErrors = {}
      for (const issue of parsed.error.issues) { const key = issue.path[0] as keyof FormValues; next[key] ??= issue.message }
      setFormErrors(next)
      setFormErrorsLive(true)
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      throw new Error(parsed.error.issues[0]?.message ?? 'Periksa isian revisi.')
    }
    setFormErrors({}); setFormErrorsLive(false)
    if (foto) { const invalid = cekFoto(foto); if (invalid) throw new Error(invalid) }
    let newPath: string | null = null
    if (foto) {
      if (!session?.user.id) throw new Error('Sesi masuk tidak ditemukan. Silakan masuk kembali.')
      newPath = `${session.user.id}/${crypto.randomUUID()}.${extensionFoto(foto)}`
      const { error } = await supabase.storage.from('pengaduan-foto').upload(newPath, foto, { contentType: foto.type, upsert: false })
      if (error) throw error
    }
    const p_data = { ...parsed.data, patokan_lokasi: parsed.data.patokan_lokasi || null, ...(newPath ? { foto_path: newPath } : hapusFoto ? { foto_path: null } : {}) }
    const { error } = await supabase.rpc('kirim_revisi', { p_jenis: 'pengaduan', p_id: item.id, p_data })
    if (error) {
      if (newPath) {
        const { error: removeError } = await supabase.storage.from('pengaduan-foto').remove([newPath])
        if (removeError) console.error('Pembersihan foto setelah revisi gagal.', removeError.message)
      }
      throw error
    }
    if ((newPath || hapusFoto) && item.foto_path) {
      const { error: removeError } = await supabase.storage.from('pengaduan-foto').remove([item.foto_path])
      if (removeError) console.error('Pembersihan foto lama setelah revisi gagal.', removeError.message)
    }
  }, onSuccess: async () => { toast.success('Revisi berhasil dikirim.'); setErrorMessage(''); await onSuccess(); await queryClient.invalidateQueries({ queryKey: ['pengaduan', 'warga'] }) }, onError: (error) => { const message = extractErrorMessage(error); setErrorMessage(message); toast.error(message) } })
  return <Card className="p-5 sm:p-7"><h2 className="text-lg font-bold">Kirim revisi</h2><p className="mt-1 text-sm text-slate-600">Perbaiki informasi sesuai tanggapan petugas. Foto yang ada akan dipertahankan jika tidak diganti atau dihapus.</p><form className="mt-5 grid gap-5" onSubmit={(event) => { event.preventDefault(); mutation.mutate() }}>
    {formErrorsLive && Object.keys(formErrors).length > 0 && <Alert role="alert" aria-live="assertive" tone="error" title="Periksa isian berikut">{Object.entries(formErrors).map(([field, message]) => <span key={field} className="block">{message}</span>)}</Alert>}
    <Field label="Kategori" required error={formErrors.kategori}><Select value={kategori} options={PENGADUAN_KATEGORI.map((value) => ({ value, label: value }))} onChange={(event) => setKategori(event.target.value as PengaduanKategori)} /></Field>
    <Field label="Judul" required error={formErrors.judul}><Input value={judul} maxLength={100} onChange={(event) => setJudul(event.target.value)} /></Field>
    <Field label="Deskripsi" required error={formErrors.deskripsi}><Textarea value={deskripsi} rows={5} maxLength={2000} onChange={(event) => setDeskripsi(event.target.value)} /></Field>
    <Field label="Patokan lokasi" error={formErrors.patokan_lokasi}><Input value={lokasi} maxLength={200} onChange={(event) => setLokasi(event.target.value)} /></Field>
    <div className="grid gap-3"><span className="text-sm font-semibold">Foto revisi (opsional)</span>{item.foto_path && !hapusFoto && !foto && <p className="text-sm text-slate-600">Foto saat ini dipertahankan.</p>}<FotoPratinjau file={foto} alt="Pratinjau foto revisi" /><input ref={inputRef} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Pilih foto revisi" onChange={(event) => { const next = event.target.files?.[0]; if (next) { const invalid = cekFoto(next); setFotoError(invalid ?? ''); if (!invalid) { setFoto(next); setHapusFoto(false) } } }} /><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>Ganti foto</Button>{item.foto_path && !hapusFoto && <Button type="button" variant="ghost" onClick={() => { setHapusFoto(true); setFoto(null) }}><AppIcon name="trash" aria-hidden="true" className="size-4" />Hapus foto saat ini</Button>}{hapusFoto && <Button type="button" variant="outline" onClick={() => setHapusFoto(false)}>Pertahankan foto</Button>}</div>{fotoError && <p role="alert" className="text-sm text-red-700">{fotoError}</p>}<p className="text-sm text-slate-600">JPG, PNG, atau WebP, maksimal 2 MB.</p></div>
    {errorMessage && <Alert tone="error">{errorMessage}</Alert>}<Button type="submit" loading={mutation.isPending}>Kirim revisi</Button>
  </form></Card>
}
