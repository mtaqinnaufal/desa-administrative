import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, CheckCircle2, QrCode, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, Field, Input, Skeleton } from '@/components/ui'
import { ErrorState, PageHeader } from '@/components/workflow'
import type { VerifikasiSuratResult } from '@/features/surat/types'
import { extractErrorMessage } from '@/lib/errors'
import { formatTanggal } from '@/lib/format'
import { supabase } from '@/lib/supabase'

const KODE_VERIFIKASI_REGEX = /^VRF-[A-Z0-9]{4}-[A-Z0-9]{4}$/

async function verifySuratCode(kode: string): Promise<VerifikasiSuratResult> {
  const { data, error } = await supabase.rpc('verifikasi_surat', { p_kode: kode })
  if (error) throw error
  return (data ?? { ditemukan: false }) as VerifikasiSuratResult
}

export function VerifikasiPage() {
  const { kode = '' } = useParams()
  const navigate = useNavigate()
  const normalizedParam = kode.trim().toUpperCase()

  const [draftKode, setDraftKode] = useState<string | null>(null)
  const [inputError, setInputError] = useState('')
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [cameraLoading, setCameraLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<{ stop: () => void } | null>(null)
  const readerRef = useRef<{ reset: () => void } | null>(null)
  const inputKode = draftKode ?? normalizedParam

  useEffect(() => {
    if (!cameraOpen) return

    let active = true
    const startupTimer = window.setTimeout(() => {
      if (active && videoRef.current && videoRef.current.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        setCameraLoading(false)
        setCameraError('Tidak ada kamera yang dapat diakses. Periksa izin kamera atau masukkan kode verifikasi secara manual.')
      }
    }, 5000)
    let reader: { reset: () => void } | null = null

    void import('@zxing/browser').then(({ BrowserQRCodeReader }) => {
      if (!active) return null
      reader = new BrowserQRCodeReader()
      readerRef.current = reader
      return reader.decodeFromVideoDevice(undefined, videoRef.current ?? undefined, (result, error, controls) => {
        controlsRef.current = controls
        if (!active) {
          controls.stop()
          return
        }
        if (videoRef.current && videoRef.current.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          window.clearTimeout(startupTimer)
          setCameraLoading(false)
        }
        if (result) {
          const scanned = result.getText().trim().toUpperCase()
          controls.stop()
          controlsRef.current = null
          setCameraOpen(false)
          setDraftKode(scanned)
          setInputError('')
          if (KODE_VERIFIKASI_REGEX.test(scanned)) navigate(`/verifikasi/${encodeURIComponent(scanned)}`)
          else setInputError('QR terbaca, tetapi kode verifikasinya tidak sesuai format LADESA.')
        } else if (error && error.name !== 'NotFoundException' && error.name !== 'ChecksumException' && error.name !== 'FormatException') {
          setCameraError('Kamera tidak dapat membaca QR. Periksa izin kamera atau gunakan input kode manual.')
        }
      })
    }).then((controls) => {
      if (controls === null) return
      if (!active) {
        controls?.stop()
        return
      }
      controlsRef.current = controls ?? null
    }).catch(() => {
      if (active) {
        window.clearTimeout(startupTimer)
        setCameraLoading(false)
        setCameraError('Kamera tidak tersedia atau izin belum diberikan. Gunakan input kode manual.')
      }
    })

    return () => {
      active = false
      controlsRef.current?.stop()
      controlsRef.current = null
      window.clearTimeout(startupTimer)
      reader?.reset()
      readerRef.current = null
    }
  }, [cameraOpen, navigate])

  const query = useQuery({
    queryKey: ['verifikasi_surat', normalizedParam],
    queryFn: () => verifySuratCode(normalizedParam),
    enabled: Boolean(normalizedParam),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleaned = inputKode.trim().toUpperCase()
    if (!cleaned) {
      setInputError('Masukkan kode verifikasi terlebih dahulu.')
      document.getElementById('verifikasi-kode-input')?.focus()
      return
    }
    if (!KODE_VERIFIKASI_REGEX.test(cleaned)) {
      setInputError('Format kode harus VRF-XXXX-XXXX (huruf kapital dan angka).')
      document.getElementById('verifikasi-kode-input')?.focus()
      return
    }
    setInputError('')
    setDraftKode(null)
    navigate(`/verifikasi/${encodeURIComponent(cleaned)}`)
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <PageHeader
        title="Verifikasi Keabsahan Surat"
        description="Masukkan kode verifikasi pada dokumen surat untuk memastikan keabsahan dokumen simulasi LADESA."
      />

      <Card className="relative overflow-hidden p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="relative grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Field
            label="Kode Verifikasi"
            htmlFor="verifikasi-kode-input"
            error={inputError}
            hint="Contoh format: VRF-ABCD-1234"
          >
            <Input
              id="verifikasi-kode-input"
              className="font-mono uppercase tracking-wide sm:min-h-12"
              value={inputKode}
              invalid={Boolean(inputError)}
              placeholder="VRF-XXXX-XXXX"
              autoCapitalize="characters"
              spellCheck={false}
              onChange={(e) => {
                setDraftKode(e.target.value.toUpperCase())
                if (inputError) setInputError('')
              }}
            />
          </Field>
          <Button type="submit" size="lg" className="sm:mb-[1.65rem]">
            <Search aria-hidden="true" className="size-4" />
            Periksa Kode
          </Button>
        </form>
        <p className="relative mt-4 flex items-center gap-2 text-xs text-slate-500">
          <QrCode aria-hidden="true" className="size-4 shrink-0" />
          Kode verifikasi juga tercantum pada surat yang telah diterbitkan.
        </p>
        <div className="mt-4 border-t border-plum-100 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setCameraError('')
              setCameraLoading(!cameraOpen)
              setCameraOpen((open) => !open)
            }}
          >
            {cameraOpen ? <X aria-hidden="true" className="size-4" /> : <QrCode aria-hidden="true" className="size-4" />}
            {cameraOpen ? 'Tutup pemindai' : 'Pindai QR dengan kamera'}
          </Button>
        </div>
        {cameraOpen && (
          <section className="mt-4 grid gap-3" aria-label="Pemindai QR">
            {(!cameraError || cameraLoading) && (
              <div className="overflow-hidden bg-plum-950">
                <video ref={videoRef} className="aspect-video max-h-80 w-full object-cover" muted playsInline aria-label="Pratinjau kamera pemindai QR" />
              </div>
            )}
            {cameraLoading && <p className="text-sm text-slate-600" role="status">Mengaktifkan kamera… Arahkan QR surat ke kamera.</p>}
            {cameraError && <Alert tone="warning" title="Pemindai belum siap">{cameraError}</Alert>}
          </section>
        )}
      </Card>

      {normalizedParam && (
        <>
          {query.isLoading ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : query.isError ? (
            <ErrorState
              message={extractErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          ) : query.data?.ditemukan ? (
            <Card className="relative overflow-hidden p-0">
              <div className="relative border-b border-plum-100 bg-plum-50/60 p-5 sm:p-6">
                <div className="relative flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-800">
                    <ShieldCheck aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-plum-950">
                      <BadgeCheck aria-hidden="true" className="size-5 text-emerald-700" />
                      Surat terverifikasi sebagai dokumen simulasi LADESA
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Data sensitif seperti NIK dan alamat tidak ditampilkan untuk menjaga privasi warga.
                    </p>
                  </div>
                </div>
              </div>

              <dl className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Jenis Surat</dt>
                  <dd className="mt-1.5 font-semibold text-plum-950">
                    {query.data.jenis_nama} ({query.data.jenis_kode})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Nomor Surat</dt>
                  <dd className="mt-1.5 break-all font-mono text-sm font-semibold text-plum-950">
                    {query.data.nomor_surat}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Tanggal Terbit</dt>
                  <dd className="mt-1.5 text-sm text-slate-800">
                    {query.data.tanggal_terbit ? formatTanggal(query.data.tanggal_terbit) : '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Penerbit</dt>
                  <dd className="mt-1.5 text-sm text-slate-800">{query.data.desa ?? '-'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Nama Pemohon (Disamarkan)</dt>
                  <dd className="mt-1.5 font-mono text-sm font-semibold text-plum-950">
                    {query.data.nama_disamarkan ?? '-'}
                  </dd>
                </div>
              </dl>
              <div className="flex items-center gap-2 border-t border-plum-100 bg-plum-50/40 px-5 py-3 text-xs text-slate-600 sm:px-6">
                <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-emerald-700" />
                <span>Hasil pemeriksaan ditampilkan tanpa membuka data pribadi pemohon.</span>
              </div>
            </Card>
          ) : (
            <Alert tone="warning" title="Kode verifikasi tidak ditemukan">
              <div className="flex items-start gap-2">
                <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>
                  Kode <span className="font-mono font-semibold">{normalizedParam}</span> tidak
                  terdaftar pada sistem atau surat belum diterbitkan. Periksa kembali kode pada
                  dokumen Anda.
                </span>
              </div>
            </Alert>
          )}
        </>
      )}
    </div>
  )
}
