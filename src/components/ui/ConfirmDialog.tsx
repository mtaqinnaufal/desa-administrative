import type { ReactNode } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
  loading?: boolean
  variant?: 'primary' | 'danger'
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = 'Konfirmasi', cancelLabel = 'Batal', onConfirm, loading = false, variant = 'primary' }: ConfirmDialogProps) {
  const confirm = () => {
    void Promise.resolve(onConfirm()).then(() => onOpenChange(false)).catch(() => undefined)
  }
  const busy = loading

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={typeof description === 'string' ? description : undefined}
      footer={<>
        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>{cancelLabel}</Button>
        <Button variant={variant} onClick={confirm} loading={busy}>{confirmLabel}</Button>
      </>}
    >
      {description && typeof description !== 'string' ? <div className="text-sm text-slate-700">{description}</div> : null}
    </Dialog>
  )
}
