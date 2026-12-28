import { useCallback, useEffect, useRef, useState } from 'react'

import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, Field, Input, Skeleton } from '@/components/ui'
import { ErrorState, PageHeader } from '@/components/workflow'
import type { VerifikasiSuratResult } from '@/features/surat/types'
import { extractErrorMessage } from '@/lib/errors'
import { formatTanggal } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { AppIcon } from '@/components/icons'

import { startCamera } from '../camera'
import { readQrImage, verificationCodePattern } from '../qr'

const invalidQr = 'QR ini tidak berisi kode verifikasi surat LADESA. Gunakan QR pada surat yang diterbitkan desa.'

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
  const [cameraReady, setCameraReady] = useState(false)
  const [scanError, setScanError] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const resultRef = useRef<HTMLElement>(null)
  const inputKode = draftKode ?? normalizedParam

  const verifyCode = useCallback(
    (code: string) => {
      setImage(null)
      setCameraOpen(false)
      setScanError('')
      setInputError('')
      setDraftKode(null)
      navigate(`/verifikasi/${encodeURIComponent(code)}`)
    },
    [navigate],
  )

  useEffect(() => {
    if (!cameraOpen || !videoRef.current) return
    videoRef.current.scrollIntoView({ block: 'nearest' })
    return startCamera(videoRef.current, {
      onReady: () => setCameraReady(true),
      onCode: verifyCode,
      onInvalid: () => setScanError(invalidQr),
      onError: (message) => {
        setCameraOpen(false)
        setScanError(message)
      },
    })
  }, [cameraOpen, verifyCode])

  useEffect(() => {
    if (!image) return
    let cancelled = false
    void readQrImage(image)
      .then((code) => {
        if (cancelled) return
        if (code) verifyCode(code)
        else setScanError(invalidQr)
      })
      .catch(() => {
        if (!cancelled)
          setScanError('QR tidak terbaca. Pilih gambar yang lebih jelas atau potong gambar di sekitar QR.')
      })
      .finally(() => {
        if (!cancelled) setImage(null)
      })
    return () => {
      cancelled = true
    }
  }, [image, verifyCode])

  const query = useQuery({
    queryKey: ['verifikasi_surat', normalizedParam],
    queryFn: () => verifySuratCode(normalizedParam),
    enabled: Boolean(normalizedParam),
  })

  useEffect(() => {
    if (!normalizedParam || query.isLoading) return
    const frame = requestAnimationFrame(() => {
      resultRef.current?.focus({ preventScroll: true })
      resultRef.current?.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(frame)
  }, [normalizedParam, query.isLoading])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleaned = inputKode.trim().toUpperCase()
    if (!cleaned) {
      setInputError('Masukkan kode verifikasi terlebih dahulu.')
      document.getElementById('verifikasi-kode-input')?.focus()
      return
    }
    if (!verificationCodePattern.test(cleaned)) {
      setInputError('Format kode harus VRF-XXXX-XXXX (huruf kapital dan angka).')
      document.getElementById('verifikasi-kode-input')?.focus()
      return
    }
    verifyCode(cleaned)
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <PageHeader
        title="Verifikasi Keabsahan Surat"
        description="Pindai QR pada surat LADESA atau masukkan kode verifikasi yang tercetak di bawahnya."
      />

      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            type="button"
            variant={cameraOpen ? 'outline' : 'primary'}
            disabled={Boolean(image)}
            aria-expanded={cameraOpen}
            onClick={() => {
              setCameraReady(false)
              setScanError('')
              setInputError('')
              setCameraOpen(!cameraOpen)
            }}
          >
            <AppIcon name={cameraOpen ? 'close' : 'qr-code'} aria-hidden="true" className="size-5" />
            {cameraOpen ? 'Tutup pemindai' : 'Pindai QR dengan kamera'}
          </Button>
          <Button
            type="button"
            variant="outline"
            loading={Boolean(image)}
            onClick={() => {
              setCameraOpen(false)
              fileRef.current?.click()
            }}
          >
            <AppIcon name="image" aria-hidden="true" className="size-5" />
            Pilih gambar QR
          </Button>
          <input
            ref={fileRef}
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp"
            aria-label="Gambar QR surat"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (!file) return
              setInputError('')
              setScanError('')
              setImage(file)
            }}
          />
        </div>
        {cameraOpen && (
          <section className="mt-4 grid gap-3" aria-label="Pemindai QR">
            <video
              ref={videoRef}
              className="scroll-mb-20 h-[min(42dvh,22rem)] w-full rounded-2xl bg-plum-950 object-contain"
              muted
              autoPlay
              playsInline
              aria-label="Pratinjau kamera pemindai QR"
            />
            <p role="status" className="text-slate-700">
              {cameraReady
                ? 'Arahkan kamera ke QR surat. Pastikan seluruh kode terlihat.'
                : 'Menunggu kamera. Izinkan akses jika diminta…'}
            </p>
          </section>
        )}
        {image && (
          <p className="mt-3" role="status">
            Membaca gambar di perangkat Anda…
          </p>
        )}
        {scanError && (
          <Alert className="mt-4" tone="warning">
            {scanError}
          </Alert>
        )}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        >
          <Field
            label="Kode Verifikasi"
            htmlFor="verifikasi-kode-input"
            error={inputError}
            hint="Contoh format: VRF-ABCD-1234"
          >
            <Input
              id="verifikasi-kode-input"
              name="kode"
              autoComplete="off"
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
          <Button type="submit" variant="outline" size="lg" className="sm:mb-[1.65rem]">
            <AppIcon name="search" className="size-4" />
            Periksa Kode
          </Button>
        </form>
      </Card>

      {normalizedParam && !cameraOpen && !image && !scanError && (
        <section ref={resultRef} tabIndex={-1} aria-live="polite" aria-label="Hasil verifikasi surat">
          {query.isLoading ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : query.isError ? (
            <ErrorState message={extractErrorMessage(query.error)} onRetry={() => void query.refetch()} />
          ) : query.data?.ditemukan ? (
            <Card className="relative overflow-hidden p-0">
              <div className="relative border-b border-plum-100 bg-plum-50/60 p-5 sm:p-6">
                <div className="relative flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-800">
                    <AppIcon name="shield-check" className="size-5" />
                  </span>
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-plum-950">
                      <AppIcon name="badge-check" className="size-5 shrink-0 text-emerald-700" />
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
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                    Nama Pemohon (Disamarkan)
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-semibold text-plum-950">
                    {query.data.nama_disamarkan ?? '-'}
                  </dd>
                </div>
              </dl>
              <div className="flex items-center gap-2 border-t border-plum-100 bg-plum-50/40 px-5 py-3 text-xs text-slate-600 sm:px-6">
                <AppIcon name="check-circle" className="size-4 shrink-0 text-emerald-700" />
                <span>Hasil pemeriksaan ditampilkan tanpa membuka data pribadi pemohon.</span>
              </div>
            </Card>
          ) : (
            <Alert tone="warning" title="Kode verifikasi tidak ditemukan">
              <div className="flex items-start gap-2">
                <AppIcon name="shield-alert" className="mt-0.5 size-4 shrink-0" />
                <span>
                  Kode <span className="font-mono font-semibold">{normalizedParam}</span> tidak terdaftar pada
                  sistem atau surat belum diterbitkan. Periksa kembali kode pada dokumen Anda.
                </span>
              </div>
            </Alert>
          )}
        </section>
      )}
    </div>
  )
}
