import { useState } from 'react'
import { toast } from 'sonner'
import type { AksiAdmin, JenisLayanan, StatusLayanan } from '@/types/domain'
import { useAuth } from '@/lib/auth'
import { aksiAdminUntuk } from '@/lib/status'
import { extractErrorMessage } from '@/lib/errors'
import { queryClient } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import { Alert, Button, Dialog, Textarea } from '@/components/ui'
import { cn } from '@/components/ui/utils'

const RPC_BY_JENIS: Record<JenisLayanan, string> = {
  surat: 'aksi_surat',
  pengaduan: 'aksi_pengaduan',
  bansos: 'aksi_bansos',
  aset: 'aksi_peminjaman',
}

const ACTIONS: Record<AksiAdmin, { label: string; variant: 'primary' | 'outline' | 'danger' }> = {
  setujui: { label: 'Setujui', variant: 'primary' },
  minta_revisi: { label: 'Minta Revisi', variant: 'outline' },
  tolak: { label: 'Tolak', variant: 'danger' },
}

export interface ApprovalPanelProps {
  jenis: JenisLayanan
  id: string
  status: StatusLayanan
  onSuccess?: () => void
  className?: string
}

export function ApprovalPanel({ jenis, id, status, onSuccess, className }: ApprovalPanelProps) {
  const { profile } = useAuth()
  const actions = profile ? aksiAdminUntuk(profile.role, status) : []
  const [action, setAction] = useState<AksiAdmin | null>(null)
  const [catatan, setCatatan] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [confirmReady, setConfirmReady] = useState(false)
  const noteRequired = action === 'minta_revisi' || action === 'tolak' || jenis === 'pengaduan'
  const trimmed = catatan.trim()
  const tooShort = noteRequired && trimmed.length < 10
  const tooLong = trimmed.length > 500

  if (!actions.length) return null

  const startAction = (nextAction: AksiAdmin) => {
    setAction(nextAction)
    setCatatan('')
    setErrorMessage('')
    setConfirm(nextAction === 'tolak' || (nextAction === 'setujui' && profile?.role === 'admin_pusat'))
    setConfirmReady(false)
  }

  const submit = async () => {
    if (!action || busy || tooShort || tooLong) return
    const submittedAction = action
    setBusy(true)
    setErrorMessage('')
    try {
      const { error } = await supabase.rpc(RPC_BY_JENIS[jenis], {
        p_id: id,
        p_aksi: submittedAction,
        p_catatan: trimmed || null,
      })
      if (error) throw error
      toast.success(`${ACTIONS[submittedAction].label} berhasil disimpan.`)
      await queryClient.invalidateQueries()
      onSuccess?.()
      setAction(null)
      setConfirm(false)
      setConfirmReady(false)
    } catch (error) {
      const message = extractErrorMessage(error)
      setErrorMessage(message)
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  const actionTitle = action ? `${ACTIONS[action].label} pengajuan` : 'Aksi pengajuan'
  const valid = !tooShort && !tooLong

  return (
    <section className={cn('grid gap-3', className)} aria-label="Tindakan verifikasi">
      <div className="flex flex-wrap gap-2">
        {actions.map((item) => <Button key={item} variant={ACTIONS[item].variant} onClick={() => startAction(item)}>{ACTIONS[item].label}</Button>)}
      </div>
      <Dialog
        open={Boolean(action) && !confirmReady}
        onOpenChange={(open) => { if (!open && !busy) { setAction(null); setConfirm(false); setConfirmReady(false) } }}
        title={actionTitle}
        description={noteRequired ? 'Catatan wajib diisi antara 10–500 karakter.' : 'Catatan bersifat opsional.'}
        footer={<>
          <Button variant="outline" onClick={() => setAction(null)} disabled={busy}>Batal</Button>
          <Button onClick={() => confirm ? setConfirmReady(true) : void submit()} loading={busy} disabled={!valid}>{confirm ? 'Lanjutkan' : ACTIONS[action ?? 'setujui'].label}</Button>
        </>}
      >
        <label htmlFor={`approval-note-${id}`} className="mb-2 block text-sm font-semibold text-plum-900">Catatan{noteRequired ? ' (wajib)' : ' (opsional)'}</label>
        <Textarea id={`approval-note-${id}`} value={catatan} onChange={(event) => setCatatan(event.target.value)} maxLength={500} rows={4} invalid={tooShort || tooLong} aria-describedby={`approval-note-help-${id}`} placeholder={jenis === 'pengaduan' ? 'Tuliskan tanggapan untuk warga…' : 'Tambahkan catatan bila diperlukan…'} />
        <div id={`approval-note-help-${id}`} className="mt-1 flex justify-between text-xs text-slate-600"><span>{tooShort ? 'Minimal 10 karakter.' : tooLong ? 'Maksimal 500 karakter.' : ' '}</span><span>{trimmed.length}/500</span></div>
        {errorMessage && <Alert tone="error" className="mt-3">{errorMessage}</Alert>}
      </Dialog>
      <Dialog
        open={Boolean(action) && confirmReady}
        onOpenChange={(open) => { if (!open && !busy) setConfirmReady(false) }}
        title={actionTitle}
        description={action === 'tolak' ? 'Pengajuan akan ditolak dan keputusan ini tidak dapat dibatalkan.' : 'Persetujuan akhir akan menyelesaikan pengajuan.'}
        footer={<>
          <Button variant="outline" onClick={() => setConfirmReady(false)} disabled={busy}>Kembali</Button>
          <Button variant={action === 'tolak' ? 'danger' : 'primary'} onClick={() => void submit()} loading={busy} disabled={!valid}>{ACTIONS[action ?? 'setujui'].label}</Button>
        </>}
      >
        {action === 'tolak' && <p className="text-sm text-slate-700">Pastikan alasan penolakan jelas untuk pemohon.</p>}
        {noteRequired && <div className="mt-3 rounded-xl border border-plum-100 bg-plum-50/70 p-3 text-sm text-slate-700">Catatan: {trimmed || 'Belum diisi'}{tooShort && <span className="mt-1 block text-red-700">Minimal 10 karakter.</span>}</div>}
        {errorMessage && <Alert tone="error" className="mt-3">{errorMessage}</Alert>}
      </Dialog>
    </section>
  )
}
