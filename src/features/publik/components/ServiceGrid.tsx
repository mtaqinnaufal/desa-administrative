import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { Reveal, Skeleton } from '@/components/ui'
import { ServiceCard } from './ServiceCard'
import { filterLetters, type Letter } from '../search'

interface Props {
  letters?: Letter[]
  search?: string
  reset?: () => void
}

export function ServiceGrid({ letters, search = '', reset }: Props) {
  const results = letters && filterLetters(letters, search)
  return (
    <section id="surat" tabIndex={-1} className="letter-section" aria-labelledby="letter-title">
      <Reveal>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="letter-title">Layanan Surat</h2>
          {reset && (
            <Link to="/layanan" className="flex min-h-12 items-center gap-2 font-bold text-primary hover:underline">
              Semua layanan <AppIcon name="arrow-right" aria-hidden="true" />
            </Link>
          )}
        </div>
        <div role="status" className="break-words text-slate-700">
          {search.trim() && results && (
            <p>
              {results.length} hasil untuk “{search.trim()}”.{' '}
              <button type="button" className="min-h-12 font-semibold text-primary underline" onClick={reset}>
                Hapus pencarian
              </button>
            </p>
          )}
          {results?.length === 0 &&
            (letters?.length
              ? 'Coba kata lain, misalnya “usaha” atau “SKTM”.'
              : 'Belum ada jenis surat yang tersedia.')}
        </div>
      </Reveal>
      <Reveal className="letter-grid-reveal" delay={60}>
        <div className="letter-grid" aria-busy={!results}>
          {results
            ? results.map((letter) => <ServiceCard key={letter.kode} letter={letter} />)
            : Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-60" />)}
        </div>
      </Reveal>
    </section>
  )
}
