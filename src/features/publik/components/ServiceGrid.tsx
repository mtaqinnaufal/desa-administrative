import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { Reveal, Skeleton } from '@/components/ui'
import { cn } from '@/components/ui/utils'
import { ServiceCard } from './ServiceCard'
import { filterLetters, type Letter } from '../search'

interface Props {
  letters?: Letter[]
  search?: string
  reset?: () => void
  mobileCarousel?: boolean
}

export function ServiceGrid({ letters, search = '', reset, mobileCarousel = false }: Props) {
  const results = letters && filterLetters(letters, search)
  const railRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLSpanElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const count = results?.length ?? 0
  const useRail = mobileCarousel && (!results || count > 1)

  const syncRail = useCallback(() => {
    const rail = railRef.current
    if (!rail) return
    const maxScroll = rail.scrollWidth - rail.clientWidth
    setCanPrev(rail.scrollLeft > 4)
    setCanNext(rail.scrollLeft < maxScroll - 4)

    const cards = Array.from(rail.children) as HTMLElement[]
    if (cards.length > 0) {
      const origin = rail.scrollLeft + 16
      let closest = 0
      let best = Infinity
      for (let i = 0; i < cards.length; i++) {
        const dist = Math.abs(cards[i].offsetLeft - origin)
        if (dist < best) {
          best = dist
          closest = i
        }
      }
      setActiveIndex(closest)
    }

    const thumb = thumbRef.current
    if (thumb && rail.scrollWidth > 0) {
      const ratio = Math.min(1, rail.clientWidth / rail.scrollWidth)
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, rail.scrollLeft / maxScroll)) : 0
      const travel = ratio > 0 ? (1 / ratio - 1) * progress * 100 : 0
      thumb.style.width = `${(ratio * 100).toFixed(2)}%`
      thumb.style.transform = `translate3d(${travel.toFixed(2)}%, 0, 0)`
    }
  }, [])

  useEffect(() => {
    if (!useRail) return
    const rail = railRef.current
    if (!rail) return
    let frame = 0
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(() => {
        frame = 0
        syncRail()
      })
    }
    syncRail()
    rail.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      rail.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [useRail, count, syncRail])

  useEffect(() => {
    if (!useRail || !railRef.current) return
    railRef.current.scrollLeft = 0
    setActiveIndex(0)
    syncRail()
  }, [search, useRail, syncRail])

  const scrollStep = (direction: -1 | 1) => {
    const rail = railRef.current
    if (!rail) return
    const first = rail.firstElementChild as HTMLElement | null
    const step = first ? first.offsetWidth + 14 : Math.max(240, rail.clientWidth * 0.8)
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    rail.scrollBy({ left: direction * step, behavior })
  }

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
        <div
          ref={railRef}
          className={cn('letter-grid', useRail && 'letter-carousel')}
          aria-busy={!results}
          role={useRail ? 'region' : undefined}
          aria-label={useRail ? 'Daftar layanan surat' : undefined}
        >
          {results
            ? results.map((letter) => <ServiceCard key={letter.kode} letter={letter} />)
            : Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56 sm:h-60" />)}
        </div>
        {useRail && count > 1 && (
          <div className="letter-rail-controls">
            <div className="letter-rail-track" aria-hidden="true">
              <span ref={thumbRef} className="letter-rail-thumb" />
            </div>
            <span className="letter-rail-count" aria-live="polite">
              {Math.min(count, activeIndex + 1)} / {count}
            </span>
            <div className="letter-rail-buttons">
              <button
                type="button"
                aria-label="Layanan sebelumnya"
                disabled={!canPrev}
                onClick={() => scrollStep(-1)}
              >
                <AppIcon name="arrow-left" aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Layanan berikutnya"
                disabled={!canNext}
                onClick={() => scrollStep(1)}
              >
                <AppIcon name="arrow-right" aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        )}
      </Reveal>
    </section>
  )
}
