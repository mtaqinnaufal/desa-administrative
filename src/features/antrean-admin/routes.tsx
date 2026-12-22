import type { RouteObject } from 'react-router-dom'
import { Card } from '@/components/ui'
import { PageHeader } from '@/components/workflow'
import { withShell } from '@/app/guards'
import { useAuth } from '@/lib/auth'

function AdminDashboard() {
  const { profile } = useAuth()
  const area = profile?.rt?.kode ?? profile?.rw?.kode ?? 'wilayah Anda'
  return (
    <div className="grid gap-6">
      <PageHeader title="Dasbor wilayah" description={`Ringkasan layanan untuk ${area}.`} />
      <Card className="p-6 sm:p-8">
        <p className="eyebrow">Antrean administrasi</p>
        <h2 className="mt-2 text-xl font-bold text-slate-950">Dasbor wilayah segera hadir</h2>
        <p className="mt-2 max-w-2xl text-slate-600">Ringkasan pengajuan, tenggat, dan antrean akan ditampilkan setelah modul administrasi siap.</p>
      </Card>
    </div>
  )
}

export const routes: RouteObject[] = [
  { path: '/admin', element: withShell(['admin_rt', 'admin_rw'], <AdminDashboard />) },
]
