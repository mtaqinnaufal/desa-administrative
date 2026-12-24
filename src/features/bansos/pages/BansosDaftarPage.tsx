import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Alert, Badge, Button, Card, Skeleton } from '@/components/ui'
import { ErrorState, PageHeader } from '@/components/workflow'
import { useAuth } from '@/lib/auth'
import { extractErrorMessage } from '@/lib/errors'
import { formatAngka, formatTanggal, todayWIB } from '@/lib/format'
import { queryClient } from '@/lib/query'
import { BansosPendaftaranFields } from '../components/BansosPendaftaranFields'
import { PemohonInfoCard } from '../components/PemohonInfoCard'
import { daftarBansos, fetchProgramBansosPublik, fetchWargaBansosList } from '../queries'
import {
  bansosPendaftaranSchema,
  isProgramOpenForRegistration,
  toBansosFormPayload,
  type BansosPendaftaranFormValues,
} from '../schema'

export function BansosDaftarPage() {
  const { programId = '' } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [submitError, setSubmitError] = useState('')

  const programQuery = useQuery({
    queryKey: ['bansos', 'program-publik'],
    queryFn: fetchProgramBansosPublik,
  })

  const wargaListQuery = useQuery({
    queryKey: ['bansos', 'warga-list', profile?.id],
    queryFn: () => fetchWargaBansosList(profile!.id),
    enabled: Boolean(profile?.id),
  })

  const program = useMemo(
    () => programQuery.data?.find((item) => item.id === programId) ?? null,
    [programQuery.data, programId],
  )

  const existingPendaftaran = useMemo(
    () => wargaListQuery.data?.find((item) => item.program_id === programId) ?? null,
    [wargaListQuery.data, programId],
  )

  const eligibility = useMemo(() => {
    if (!program) return { eligible: false, reason: 'Program tidak ditemukan.' }
    return isProgramOpenForRegistration(program, todayWIB())
  }, [program])

  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<BansosPendaftaranFormValues>({
    resolver: zodResolver(bansosPendaftaranSchema),
    defaultValues: {
      alasan: '',
      penghasilan: 0,
      tanggungan: 0,
      kondisi_khusus: '',
    },
  })

  const mutation = useMutation({
    mutationFn: (values: BansosPendaftaranFormValues) => {
      const parsed = bansosPendaftaranSchema.parse(values)
      return daftarBansos(programId, toBansosFormPayload(parsed))
    },
    onSuccess: async (res) => {
      toast.success(`Pendaftaran bansos terkirim (${res.kode_resi}).`)
      await queryClient.invalidateQueries({ queryKey: ['bansos'] })
      navigate(`/app/bansos/pengajuan/${res.id}`, { replace: true })
    },
    onError: (err) => {
      const msg = extractErrorMessage(err)
      setSubmitError(msg)
      toast.error(msg)
    },
  })

  const isLoading = programQuery.isLoading || wargaListQuery.isLoading
  const isError = programQuery.isError || wargaListQuery.isError

  return (
    <div className="grid gap-6">
      <PageHeader
        title={program ? `Daftar: ${program.nama}` : 'Daftar Program Bantuan Sosial'}
        description="Lengkapi data kebutuhan dan kondisi keluarga Anda untuk diverifikasi oleh RT, RW, dan Admin Pusat."
        backTo="/app/bansos"
      />

      {isLoading ? (
        <div className="grid gap-4">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : isError ? (
        <ErrorState
          message={extractErrorMessage(programQuery.error ?? wargaListQuery.error)}
          onRetry={() => {
            void programQuery.refetch()
            void wargaListQuery.refetch()
          }}
        />
      ) : !program ? (
        <ErrorState
          title="Program tidak ditemukan"
          message="Program bantuan sosial yang Anda pilih tidak tersedia."
        />
      ) : (
        <>
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{program.kategori}</Badge>
              <Badge tone={eligibility.eligible ? 'green' : 'amber'}>
                {eligibility.eligible ? 'Pendaftaran Dibuka' : 'Tidak Dapat Mendaftar'}
              </Badge>
            </div>
            <h2 className="mt-2 text-lg font-bold text-slate-950">{program.nama}</h2>
            <p className="mt-1 text-sm text-slate-700">{program.deskripsi}</p>
            <p className="mt-3 text-xs text-slate-600">
              Periode: {formatTanggal(program.periode_mulai)} –{' '}
              {formatTanggal(program.periode_selesai)} · Kuota terisi:{' '}
              {formatAngka(program.terisi)} / {formatAngka(program.kuota)} (sisa{' '}
              {formatAngka(program.sisa)})
            </p>
            {program.syarat.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Persyaratan Program
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {program.syarat.map((s, idx) => (
                    <li key={`syarat-${idx}`}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          {existingPendaftaran ? (
            <Alert tone="warning" title="Anda sudah terdaftar pada program ini">
              <p className="mt-1 text-sm">
                Setiap warga hanya dapat mendaftar satu kali per program (kode resi:{' '}
                <span className="font-mono font-semibold">{existingPendaftaran.kode_resi}</span>).
              </p>
              <div className="mt-3">
                <Link to={`/app/bansos/pengajuan/${existingPendaftaran.id}`}>
                  <Button size="sm">Lihat Status Pendaftaran</Button>
                </Link>
              </div>
            </Alert>
          ) : !eligibility.eligible ? (
            <Alert tone="warning" title="Pendaftaran tidak tersedia">
              <p className="mt-1 text-sm">{eligibility.reason}</p>
              <div className="mt-3">
                <Link to="/app/bansos">
                  <Button variant="outline" size="sm">
                    Kembali ke Daftar Program
                  </Button>
                </Link>
              </div>
            </Alert>
          ) : (
            <>
              <PemohonInfoCard pemohon={profile} title="Identitas Pemohon (Otomatis dari Profil)" />

              <Card className="p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-900">Formulir Pendaftaran</h2>
                <form
                  className="mt-4 grid gap-5"
                  onSubmit={handleSubmit((values) => {
                    setSubmitError('')
                    mutation.mutate(values)
                  })}
                  noValidate
                >
                  <BansosPendaftaranFields
                    control={control}
                    register={register}
                    errors={errors}
                    watch={watch}
                    disabled={mutation.isPending}
                  />

                  <div aria-live="polite">
                    {submitError && <Alert tone="error">{submitError}</Alert>}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
                    <Link to="/app/bansos">
                      <Button variant="outline" disabled={mutation.isPending}>
                        Batal
                      </Button>
                    </Link>
                    <Button type="submit" loading={mutation.isPending}>
                      Kirim Pendaftaran
                    </Button>
                  </div>
                </form>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  )
}
