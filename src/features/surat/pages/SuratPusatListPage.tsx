import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/icons'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Button, Card, Field, Input, Select, Skeleton } from '@/components/ui'
import { EmptyState, ErrorState, PageHeader, SlaBadge, StatusBadge } from '@/components/workflow'
import { extractErrorMessage } from '@/lib/errors'
import { formatTanggalJam } from '@/lib/format'
import type { StatusSurat, SuratKode } from '@/types/domain'
import { fetchJenisSuratList, fetchPusatSuratList } from '../queries'

const STATUS_OPTIONS: { value: StatusSurat; label: string }[] = [
  { value: 'menunggu_rt', label: 'Menunggu Verifikasi RT' },
  { value: 'menunggu_rw', label: 'Menunggu Verifikasi RW' },
  { value: 'menunggu_pusat', label: 'Menunggu Keputusan Admin Pusat' },
  { value: 'revisi', label: 'Perlu Revisi Warga' },
  { value: 'disetujui', label: 'Surat Terbit' },
  { value: 'ditolak', label: 'Ditolak' },
  { value: 'dibatalkan', label: 'Dibatalkan' },
]

export function SuratPusatListPage() {
  const [status, setStatus] = useState<StatusSurat | ''>('')
  const [jenis, setJenis] = useState<SuratKode | ''>('')
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [search, setSearch] = useState('')

  const jenisQuery = useQuery({
    queryKey: ['jenis_surat'],
    queryFn: fetchJenisSuratList,
  })

  const suratQuery = useQuery({
    queryKey: ['surat', 'pusat', { status, jenis, dari, sampai }],
    queryFn: () => fetchPusatSuratList({ status, jenis, dari, sampai }),
  })

  const filteredItems = useMemo(() => {
    const items = suratQuery.data ?? []
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) => {
      const nama = item.pemohon?.nama_lengkap?.toLowerCase() ?? ''
      const resi = item.kode_resi.toLowerCase()
      const verif = item.kode_verifikasi?.toLowerCase() ?? ''
      const nomor = item.nomor_surat?.toLowerCase() ?? ''
      return nama.includes(q) || resi.includes(q) || verif.includes(q) || nomor.includes(q)
    })
  }, [suratQuery.data, search])

  const hasFilter = Boolean(status || jenis || dari || sampai || search)
  const resetFilters = () => {
    setStatus('')
    setJenis('')
    setDari('')
    setSampai('')
    setSearch('')
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Daftar Permohonan Surat"
        description="Pantau dan verifikasi seluruh permohonan surat warga di Desa Sumbermakmur."
      />

      <Card className="p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Cari" htmlFor="pusat-surat-search" className="sm:col-span-2 lg:col-span-2">
            <div className="relative">
              <AppIcon name="search"
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
              <Input
                id="pusat-surat-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nama pemohon, kode resi, kode verifikasi…"
                className="pl-9"
              />
            </div>
          </Field>

          <Field label="Status" htmlFor="pusat-surat-status">
            <Select
              id="pusat-surat-status"
              value={status}
              placeholder="Semua status"
              options={STATUS_OPTIONS}
              onChange={(e) => setStatus(e.target.value as StatusSurat | '')}
            />
          </Field>

          <Field label="Jenis Surat" htmlFor="pusat-surat-jenis">
            <Select
              id="pusat-surat-jenis"
              value={jenis}
              placeholder="Semua jenis"
              options={(jenisQuery.data ?? []).map((j) => ({
                value: j.kode,
                label: `${j.kode} — ${j.nama}`,
              }))}
              onChange={(e) => setJenis(e.target.value as SuratKode | '')}
            />
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label="Dari" htmlFor="pusat-surat-dari">
              <Input
                id="pusat-surat-dari"
                type="date"
                value={dari}
                onChange={(e) => setDari(e.target.value)}
              />
            </Field>
            <Field label="Sampai" htmlFor="pusat-surat-sampai">
              <Input
                id="pusat-surat-sampai"
                type="date"
                value={sampai}
                onChange={(e) => setSampai(e.target.value)}
              />
            </Field>
          </div>
        </div>

        {hasFilter && (
          <div className="mt-3 flex justify-end">
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Atur ulang filter
            </Button>
          </div>
        )}
      </Card>

      {suratQuery.isLoading ? (
        <div className="grid gap-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : suratQuery.isError ? (
        <ErrorState
          message={extractErrorMessage(suratQuery.error)}
          onRetry={() => void suratQuery.refetch()}
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<AppIcon name="document" aria-hidden="true" className="size-6" />}
          title="Tidak ada permohonan surat"
          description={
            hasFilter
              ? 'Tidak ada permohonan surat yang sesuai dengan filter saat ini.'
              : 'Belum ada permohonan surat yang tercatat.'
          }
          action={
            hasFilter ? (
              <Button variant="outline" onClick={resetFilters}>
                Tampilkan semua
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Resi &amp; Jenis</th>
                  <th className="px-4 py-3 font-semibold">Pemohon</th>
                  <th className="px-4 py-3 font-semibold">Status &amp; SLA</th>
                  <th className="px-4 py-3 font-semibold">Nomor / Verifikasi</th>
                  <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item) => {
                  const wilayah =
                    [item.pemohon?.rt?.kode, item.pemohon?.rw?.kode].filter(Boolean).join(' / ') ||
                    '—'
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-xs font-semibold text-slate-600">
                          {item.kode_resi}
                        </p>
                        <p className="font-semibold text-slate-950">
                          {item.jenis_surat?.nama ?? item.jenis_surat_kode}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatTanggalJam(item.submitted_at)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">
                          {item.pemohon?.nama_lengkap ?? '—'}
                        </p>
                        <p className="text-xs text-slate-600">{wilayah}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={item.status} jenis="surat" />
                          <SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                        {item.nomor_surat ? (
                          <div>
                            <p className="font-semibold text-slate-900">{item.nomor_surat}</p>
                            <p>{item.kode_verifikasi}</p>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link to={`/admin/surat/${item.id}`}>
                          <Button variant="outline" size="sm">
                            Buka
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 md:hidden">
            {filteredItems.map((item) => {
              const wilayah =
                [item.pemohon?.rt?.kode, item.pemohon?.rw?.kode].filter(Boolean).join(' / ') || '—'
              return (
                <Card key={item.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {item.kode_resi}
                    </span>
                    <StatusBadge status={item.status} jenis="surat" />
                    <SlaBadge status={item.status} stageEnteredAt={item.stage_entered_at} />
                  </div>
                  <h2 className="mt-2 font-bold text-slate-950">
                    {item.jenis_surat?.nama ?? item.jenis_surat_kode}
                  </h2>
                  <p className="mt-1 text-sm text-slate-700">
                    {item.pemohon?.nama_lengkap ?? '—'} · {wilayah}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatTanggalJam(item.submitted_at)}
                  </p>
                  {item.nomor_surat && (
                    <p className="mt-2 font-mono text-xs text-slate-700">
                      {item.nomor_surat} ({item.kode_verifikasi})
                    </p>
                  )}
                  <div className="mt-3 flex justify-end">
                    <Link to={`/admin/surat/${item.id}`}>
                      <Button variant="outline" size="sm">
                        Buka Detail
                      </Button>
                    </Link>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
