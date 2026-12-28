import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { Button, Dialog } from '@/components/ui'

interface Receipt {
  id: string
  kode_resi: string
}

function isReceipt(data: unknown): data is Receipt {
  return (
    !!data &&
    typeof data === 'object' &&
    'id' in data &&
    typeof data.id === 'string' &&
    'kode_resi' in data &&
    typeof data.kode_resi === 'string' &&
    data.kode_resi.startsWith('LDS-')
  )
}

// The four submission mutations return the same receipt and navigate to its detail page.
// Listen only for new successes, never replay receipts from cached or historical data.
export function ReceiptDialog() {
  const client = useQueryClient()
  const { pathname } = useLocation()
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [feedback, setFeedback] = useState('')
  useEffect(
    () =>
      client.getMutationCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'success') return
        const data = event.action.data
        if (isReceipt(data)) {
          setReceipt(data)
          setFeedback('')
        }
      }),
    [client],
  )

  if (!receipt || !pathname.endsWith('/' + receipt.id)) return null
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(receipt.kode_resi)
      setFeedback('Kode resi disalin.')
    } catch {
      setFeedback('Pilih kode di atas dan salin secara manual.')
    }
  }

  return (
    <Dialog
      open
      onOpenChange={() => setReceipt(null)}
      title="Pengajuan terkirim"
      className="glass receipt"
      description="Simpan kode resi untuk memantau pengajuan Anda."
    >
      <div className="grid justify-items-center gap-4">
        <AppIcon name="check-circle" aria-hidden="true" className="size-14 text-emerald-700" />
        <code className="max-w-full select-all font-mono text-lg font-bold text-primary sm:text-2xl">
          {receipt.kode_resi}
        </code>
        <Button onClick={copy}>Salin kode resi</Button>
        <p role="status" className="empty:sr-only">
          {feedback}
        </p>
        <Button variant="outline" onClick={() => setReceipt(null)}>
          Lihat detail pengajuan
        </Button>
      </div>
    </Dialog>
  )
}
