import type { RouteObject } from 'react-router-dom'
import { Card } from '@/components/ui'
import { PageHeader } from '@/components/workflow'
import { withShell } from '@/app/guards'
import { useAuth } from '@/lib/auth'

function WargaDashboard() {
  const { profile } = useAuth()
  return (
    <div className="grid gap-6">
      <PageHeader title={`Selamat datang, ${profile?.nama_lengkap ?? 'Warga'}`} description="Ruang layanan administrasi digital Desa Sumbermakmur." />
      <Card className="p-6 sm:p-8">
        <p className="eyebrow">Dasbor warga</p>
        <h2 className="mt-2 text-xl font-bold text-slate-950">Ringkasan layanan segera hadir</h2>
        <p className="mt-2 max-w-2xl text-slate-600">Pengajuan surat, pengaduan, bansos, dan peminjaman aset akan muncul di sini. Untuk saat ini, navigasi layanan sedang disiapkan.</p>
      </Card>
    </div>
  )
}

export const routes: RouteObject[] = [
  { path: '/app', element: withShell(['warga'], <WargaDashboard />) },
]
