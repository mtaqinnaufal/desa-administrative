import { useEffect } from 'react'
import { AppIcon } from '@/components/icons'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Alert, Button, Card, Skeleton } from '@/components/ui'
import { ErrorState } from '@/components/workflow'
import { useAuth } from '@/lib/auth'
import { extractErrorMessage } from '@/lib/errors'
import { formatTanggal } from '@/lib/format'
import { SuratQrCode } from '../components/SuratQrCode'
import { fetchDesaPublikInfo, fetchSuratDetail } from '../queries'
import { buildVerifikasiUrl, formatFieldValue, parseFieldSchema, renderTemplateBody } from '../schema'
import '../print.css'

export function SuratCetakPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()

  useEffect(() => {
    document.body.classList.add('surat-cetak-mode')
    return () => {
      document.body.classList.remove('surat-cetak-mode')
    }
  }, [])

  const detailQuery = useQuery({
    queryKey: ['surat', 'detail', id],
    queryFn: () => fetchSuratDetail(id),
    enabled: Boolean(id),
  })

  const desaQuery = useQuery({
    queryKey: ['layanan_publik', 'desa'],
    queryFn: fetchDesaPublikInfo,
  })

  const surat = detailQuery.data
  const desa = desaQuery.data
  const backUrl = profile?.role === 'warga' ? `/app/surat/${id}` : `/admin/surat/${id}`

  if (detailQuery.isLoading || desaQuery.isLoading) {
    return (
      <div className="mx-auto grid max-w-3xl gap-4">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-[36rem] w-full rounded-2xl" />
      </div>
    )
  }

  if (detailQuery.isError) {
    return (
      <ErrorState
        message={extractErrorMessage(detailQuery.error)}
        onRetry={() => void detailQuery.refetch()}
      />
    )
  }

  if (!surat) {
    return (
      <ErrorState
        title="Surat tidak ditemukan"
        message="Data surat tidak ditemukan atau Anda tidak memiliki hak akses."
      />
    )
  }

  if (surat.status !== 'disetujui' || !surat.nomor_surat || !surat.kode_verifikasi) {
    return (
      <div className="mx-auto grid max-w-2xl gap-4">
        <Alert tone="warning" title="Surat belum dapat dicetak">
          Hanya surat yang telah disetujui Admin Pusat dan memiliki nomor surat resmi yang dapat
          dicetak.
        </Alert>
        <div>
          <Link to={backUrl}>
            <Button variant="outline">
              <AppIcon name="arrow-left" aria-hidden="true" className="size-4" />
              Kembali ke Detail
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const fields = parseFieldSchema(surat.jenis_surat?.field_schema)
  const bodyText = surat.jenis_surat?.template_body
    ? renderTemplateBody(surat.jenis_surat.template_body, surat.pemohon, fields, surat.data)
    : ''
  const rtRw = [surat.pemohon?.rt?.kode, surat.pemohon?.rw?.kode].filter(Boolean).join(' / ') || '—'
  const tanggalTerbit = surat.tanggal_terbit ? formatTanggal(surat.tanggal_terbit) : '—'

  return (
    <div className="mx-auto grid max-w-4xl gap-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to={backUrl}>
          <Button variant="outline">
            <AppIcon name="arrow-left" aria-hidden="true" className="size-4" />
            Kembali ke Detail
          </Button>
        </Link>
        <Button onClick={() => window.print()}>
          <AppIcon name="printer" aria-hidden="true" className="size-4" />
          Cetak / Simpan PDF
        </Button>
      </div>

      <Card className="print-sheet mx-auto w-full max-w-[210mm] bg-white p-6 text-slate-900 shadow-sm sm:p-12">
        <header className="border-b-4 border-double border-slate-900 pb-4 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-700">
            Pemerintah Kabupaten {desa?.kabupaten ?? 'Cendana'}
          </p>
          <p className="text-sm font-bold uppercase tracking-wider text-slate-800">
            Kecamatan {desa?.kecamatan ?? 'Sukamaju'}
          </p>
          <h1 className="mt-1 text-xl font-extrabold uppercase tracking-wide text-slate-950">
            Pemerintah {desa?.nama ?? 'Desa Sumbermakmur'}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Jl. Raya Sumbermakmur No. 1, Kec. {desa?.kecamatan ?? 'Sukamaju'}, Kab.{' '}
            {desa?.kabupaten ?? 'Cendana'}
          </p>
        </header>

        <section className="mt-7 text-center">
          <h2 className="text-lg font-bold uppercase underline underline-offset-4">
            {surat.jenis_surat?.nama ?? 'Surat Keterangan'}
          </h2>
          <p className="mt-1 font-mono text-sm font-semibold text-slate-800">
            Nomor: {surat.nomor_surat}
          </p>
        </section>

        <section className="mt-6 space-y-4 text-sm leading-relaxed text-slate-900">
          <p>{bodyText}</p>

          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              Identitas Pemohon
            </h3>
            <dl className="grid gap-y-1.5 sm:grid-cols-[11rem_1fr]">
              <dt className="font-semibold">Nama Lengkap</dt>
              <dd>: {surat.pemohon?.nama_lengkap ?? '—'}</dd>
              <dt className="font-semibold">NIK</dt>
              <dd className="font-mono">: {surat.pemohon?.nik ?? '—'}</dd>
              <dt className="font-semibold">Alamat</dt>
              <dd>: {surat.pemohon?.alamat ?? '—'}</dd>
              <dt className="font-semibold">RT / RW</dt>
              <dd>: {rtRw}</dd>
            </dl>
          </div>

          {fields.length > 0 && (
            <div className="rounded-lg border border-slate-200 p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                Rincian Keterangan
              </h3>
              <dl className="grid gap-y-1.5 sm:grid-cols-[11rem_1fr]">
                {fields.map((f) => (
                  <div key={f.key} className="contents">
                    <dt className="font-semibold">{f.label}</dt>
                    <dd>: {formatFieldValue(f, surat.data[f.key])}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <p>Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>
        </section>

        <section className="mt-10 flex flex-col items-end justify-between gap-8 sm:flex-row sm:items-end">
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
            <SuratQrCode kodeVerifikasi={surat.kode_verifikasi} size={96} />
            <div className="text-xs text-slate-700">
              <p className="font-bold text-slate-900">Verifikasi Keabsahan</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-900">
                {surat.kode_verifikasi}
              </p>
              <p className="mt-1 max-w-[14rem] break-all text-[11px] text-slate-600">
                {buildVerifikasiUrl(surat.kode_verifikasi)}
              </p>
            </div>
          </div>

          <div className="min-w-[14rem] text-center text-sm">
            <p>
              Sumbermakmur, {tanggalTerbit}
            </p>
            <p className="mt-1 font-semibold">Kepala {desa?.nama ?? 'Desa Sumbermakmur'}</p>
            <div className="h-16" aria-hidden="true" />
            <p className="font-bold underline underline-offset-4">
              {desa?.penandatangan ?? 'Kepala Desa Sumbermakmur'}
            </p>
          </div>
        </section>

        <footer className="mt-8 border-t border-dashed border-slate-300 pt-3 text-center text-xs font-medium text-slate-500">
          Contoh Dokumen Simulasi LADESA — Diterbitkan secara digital untuk keperluan demonstrasi.
        </footer>
      </Card>
    </div>
  )
}
