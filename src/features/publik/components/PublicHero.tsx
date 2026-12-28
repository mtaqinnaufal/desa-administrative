import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { HeroActionPanel, type SearchProps } from './HeroActionPanel'

export function PublicHero({ count, ...props }: SearchProps & { count?: number }) {
  return (
    <section className="village-hero" aria-labelledby="welcome">
      <img
        className="village-hero-bg"
        src="/images/sumbermakmur-hero.webp"
        alt=""
        width="1344"
        height="756"
        fetchPriority="high"
        decoding="async"
      />
      <div className="village-hero-scrim" aria-hidden="true" />
      <div className="portal-width village-hero-inner">
        <div className="village-hero-copy">
          <h1 id="welcome">
            Urus Surat &amp; Sampaikan Aspirasi Desa{' '}
            <span className="village-hero-accent">dari Rumah</span>
          </h1>
          <p className="village-hero-lead">
            Cari layanan surat, cek syarat berkas, atau lacak status pengajuan dengan kode resi tanpa perlu login.
          </p>
          <HeroActionPanel {...props} />
        </div>
        <div className="village-hero-footer">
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
