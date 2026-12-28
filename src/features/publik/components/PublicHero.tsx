import { AppIcon } from '@/components/icons'
import { HeroActionPanel, type SearchProps } from './HeroActionPanel'

export function PublicHero({ count, ...props }: SearchProps & { count?: number }) {
  return (
    <section className="village-hero" aria-labelledby="welcome">
      <div>
        <p className="welcome">
          <AppIcon name="map-pin" className="size-4" aria-hidden="true" /> Halo, Warga Sumbermakmur!
        </p>
        <h1 id="welcome">
          Urus Surat &amp; Sampaikan Aspirasi Desa <span>dari Rumah</span>
        </h1>
        <HeroActionPanel {...props} />
      </div>
      <div className="village-art">
        <img src="/illustrations/pelayanan-desa.webp" alt="" width="1536" height="1024" fetchPriority="high" />
        {Boolean(count) && (
          <span className="glass">
            <AppIcon name="file-check" aria-hidden="true" />
            {count} jenis surat
          </span>
        )}
        <span className="glass">
          <AppIcon name="badge-check" aria-hidden="true" />
          Lacak tanpa login
        </span>
      </div>
    </section>
  )
}
