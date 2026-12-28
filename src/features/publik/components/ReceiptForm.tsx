import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { validReceipt } from '../search'

interface ReceiptProps {
  value: string
  setValue: (value: string) => void
  compact?: boolean
}

export function ReceiptForm({ value, setValue, compact }: ReceiptProps) {
  const [error, setError] = useState(false)
  const navigate = useNavigate()
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const code = value.trim().toUpperCase()
        if (!validReceipt(code)) {
          setError(true)
          event.currentTarget.querySelector('input')?.focus()
          return
        }
        setError(false)
        navigate('/lacak/' + encodeURIComponent(code), { state: { submittedCode: code } })
      }}
    >
      <label htmlFor="tiket" className={compact ? 'sr-only' : 'mb-3 block font-bold'}>
        Kode resi
      </label>
      <div className="action-row">
        <AppIcon name="search" aria-hidden="true" />
        <input
          id="tiket"
          name="kode"
          className="font-mono"
          value={value}
          spellCheck={false}
          autoCapitalize="characters"
          autoComplete="off"
          placeholder="LDS-SRT-2612-ABC234"
          aria-invalid={error}
          aria-describedby={error ? 'ticket-error' : 'ticket-help'}
          onChange={(event) => {
            setValue(event.target.value.toUpperCase())
            setError(false)
          }}
        />
        <button type="submit" className="portal-cta">
          Lacak
          <AppIcon name="arrow-right" aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p id="ticket-error" className="mt-2 font-medium text-red-800" role="alert">
          Masukkan kode lengkap, misalnya LDS-ADU-2612-ABC234.
        </p>
      )}
      <p id="ticket-help" className="mt-2 text-sm text-slate-600">
        Gunakan kode resi surat, pengaduan, bansos, atau aset.
      </p>
    </form>
  )
}
