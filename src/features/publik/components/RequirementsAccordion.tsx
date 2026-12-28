import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { Reveal } from '@/components/ui'
import { cn } from '@/components/ui/utils'
import type { LayananPublik } from '../data'

export function RequirementsAccordion({
  data,
  loading,
  className,
}: {
  data?: LayananPublik
  loading?: boolean
  className?: string
}) {
  return (
    <section id="syarat" tabIndex={-1} aria-labelledby="requirements-heading" className={cn('requirements', className)}>
      <Reveal>
        <h2 id="requirements-heading">Syarat Berkas</h2>
        <p>Pilih jenis surat untuk melihat berkas yang perlu disiapkan.</p>
        {data && <p>Target waktu pemeriksaan per tahap</p>}
        {data && (
          <dl>
            {(['rt', 'rw', 'pusat'] as const).map((key) => (
              <div key={key}>
                <dt>{key === 'pusat' ? 'Pusat' : key.toUpperCase()}</dt>
                <dd>{data.sla[key]} jam</dd>
              </div>
            ))}
          </dl>
        )}
      </Reveal>
      <Reveal delay={70}>
        {!data && <p role="status">{loading ? 'Memuat persyaratan…' : 'Persyaratan belum tersedia.'}</p>}
        {data?.jenis_surat.length === 0 && <p>Belum ada persyaratan yang tercatat.</p>}
        {data?.jenis_surat.map((letter) => (
          <details key={letter.kode} id={'syarat-' + letter.kode}>
            <summary>
              <AppIcon name="file-check" aria-hidden="true" />
              {letter.nama}
              <AppIcon name="chevron-down" aria-hidden="true" />
            </summary>
            <div className="requirements-body">
              <ul>
                {letter.persyaratan.map((item) => (
                  <li key={item}>
                    <AppIcon name="check-circle" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link className="portal-cta" to="/app/surat/baru">
                Pilih jenis dan ajukan surat <AppIcon name="arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </details>
        ))}
      </Reveal>
    </section>
  )
}
