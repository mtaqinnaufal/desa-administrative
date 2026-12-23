import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { buildVerifikasiUrl } from '../schema'

interface SuratQrCodeProps {
  kodeVerifikasi: string
  size?: number
  className?: string
}

export function SuratQrCode({ kodeVerifikasi, size = 128, className }: SuratQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>('')

  useEffect(() => {
    let active = true
    const url = buildVerifikasiUrl(kodeVerifikasi)
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
    })
      .then((result) => {
        if (active) setDataUrl(result)
      })
      .catch(() => {
        if (active) setDataUrl('')
      })
    return () => {
      active = false
    }
  }, [kodeVerifikasi, size])

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="grid place-items-center rounded border border-slate-200 bg-slate-50 text-xs text-slate-500"
      >
        Memuat QR…
      </div>
    )
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={`Kode QR verifikasi ${kodeVerifikasi}`}
      className={className}
    />
  )
}
