import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { ReceiptForm } from './ReceiptForm'

export interface SearchProps {
  search: string
  onSearch: (value: string) => void
}

export function HeroActionPanel({ search, onSearch }: SearchProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const tracking = location.hash === '#tiket'
  const [code, setCode] = useState('')
  return (
    <div className="glass action-panel">
      <div className="action-switch" role="group" aria-label="Pilih tindakan" data-tab={tracking ? 'tiket' : 'cari'}>
        <button type="button" aria-pressed={!tracking} onClick={() => navigate('/#cari', { replace: true })}>
          <AppIcon name="document" aria-hidden="true" />
          Cari Layanan Surat
        </button>
        <button type="button" aria-pressed={tracking} onClick={() => navigate('/#tiket', { replace: true })}>
          <AppIcon name="history" aria-hidden="true" />
          Lacak Nomor Tiket
        </button>
      </div>
      <div key={tracking ? 'tiket' : 'cari'} className="action-panel-body">
        {tracking ? (
          <ReceiptForm value={code} setValue={setCode} compact />
        ) : (
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              navigate('/#surat')
            }}
          >
            <label htmlFor="cari" className="sr-only">
              Cari layanan surat
            </label>
            <div className="action-row">
              <AppIcon name="search" aria-hidden="true" />
              <input
                type="search"
                id="cari"
                name="surat"
                placeholder="Cari surat, misalnya domisili…"
                autoComplete="off"
                value={search}
                onChange={(event) => onSearch(event.target.value)}
              />
              <button className="portal-cta" type="submit">
                Cari
                <AppIcon name="arrow-right" aria-hidden="true" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
