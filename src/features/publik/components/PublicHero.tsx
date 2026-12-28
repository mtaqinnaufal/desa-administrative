import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { HeroActionPanel, type SearchProps } from './HeroActionPanel'

export function PublicHero({ count, ...props }: SearchProps & { count?: number }) {
  const heroRef = useRef<HTMLElement>(null)
  const mediaRef = useRef<HTMLDivElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const hero = heroRef.current
    const media = mediaRef.current
    const copy = copyRef.current
    const footer = footerRef.current
    if (!hero || !media || !copy || !footer) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return

    let frame = 0
    const update = () => {
      frame = 0
      const height = hero.offsetHeight || 1
      const y = Math.max(0, window.scrollY)
      const progress = Math.min(1, y / height)
      // Stay well inside the 12% vertical bleed so edges never expose background.
      media.style.transform = `translate3d(0, ${(progress * height * 0.1).toFixed(1)}px, 0)`
      copy.style.transform = `translate3d(0, ${(progress * -26).toFixed(1)}px, 0)`
      copy.style.opacity = String(1 - Math.max(0, progress - 0.45) * 0.7)
      footer.style.transform = `translate3d(0, ${(progress * -14).toFixed(1)}px, 0)`
      footer.style.opacity = String(Math.max(0, 1 - progress * 1.1))
    }

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    const onMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        media.style.transform = ''
        copy.style.transform = ''
        copy.style.opacity = ''
        footer.style.transform = ''
        footer.style.opacity = ''
        window.removeEventListener('scroll', onScroll)
      } else {
        update()
        window.addEventListener('scroll', onScroll, { passive: true })
      }
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    reduced.addEventListener('change', onMotionChange)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      reduced.removeEventListener('change', onMotionChange)
    }
  }, [])

  return (
    <section ref={heroRef} className="village-hero" aria-labelledby="welcome">
      <div ref={mediaRef} className="village-hero-media" aria-hidden="true">
        <img
          className="village-hero-bg"
          src="/images/sumbermakmur-hero.webp"
          alt=""
          width="1344"
          height="756"
          fetchPriority="high"
          decoding="async"
        />
      </div>
      <div className="village-hero-scrim" aria-hidden="true" />
      <div className="portal-width village-hero-inner">
        <div ref={copyRef} className="village-hero-copy">
          <h1 id="welcome" className="hero-enter" style={{ '--hero-delay': '0ms' } as CSSProperties}>
            Urus Surat &amp; Sampaikan Aspirasi Desa{' '}
            <span className="village-hero-accent">dari Rumah</span>
          </h1>
          <p className="village-hero-lead hero-enter" style={{ '--hero-delay': '70ms' } as CSSProperties}>
            Cari layanan surat, cek syarat berkas, atau lacak status pengajuan dengan kode resi tanpa perlu login.
          </p>
          <div className="hero-enter" style={{ '--hero-delay': '140ms' } as CSSProperties}>
            <HeroActionPanel {...props} />
          </div>
        </div>
        <div ref={footerRef} className="village-hero-footer hero-enter" style={{ '--hero-delay': '210ms' } as CSSProperties}>
          <div className="village-hero-caption">
            <p>Desa Sumbermakmur</p>
            <p>Kec. Sukamaju · Kab. Cendana</p>
          </div>
          <Link to="/#surat" className="village-hero-jump">
            <AppIcon name="arrow-down" className="size-4" aria-hidden="true" />
            {count ? `Lihat ${count} Layanan` : 'Lihat Layanan'}
          </Link>
        </div>
      </div>
    </section>
  )
}
