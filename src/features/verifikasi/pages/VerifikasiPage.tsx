import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, CheckCircle2, QrCode, Search, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, Field, Input, Skeleton } from '@/components/ui'
import { VillageSeal } from '@/components/brand'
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
  const inputKode = draftKode ?? normalizedParam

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
        description="Masukkan kode verifikasi pada dokumen surat atau pindai QR code untuk memastikan keabsahan dokumen simulasi LADESA."
      />

      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-sky-100/70" />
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
          Kode juga tercantum di samping QR pada surat yang telah diterbitkan.
        </p>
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
                <VillageSeal className="pointer-events-none absolute -right-8 -top-10 w-40 text-plum-700/15" />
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
