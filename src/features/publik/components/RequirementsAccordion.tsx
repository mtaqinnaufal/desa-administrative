import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import type { LayananPublik } from '../data'

export function RequirementsAccordion({ data }: { data?: LayananPublik }) {
  return (
    <section id="syarat" tabIndex={-1} aria-labelledby="requirements-heading" className="requirements">
      <div>
        <h2 id="requirements-heading">Syarat Berkas</h2>
        <p>Pilih jenis surat untuk melihat berkas yang perlu disiapkan.</p>
        {data && <p>Target waktu pemeriksaan per tahap</p>}
        {data && <dl>{Object.entries(data.sla).map(([key, hours]) =>
          <div key={key}><dt>{key === 'pusat' ? 'Pusat' : key.toUpperCase()}</dt><dd>{hours} jam</dd></div>
        )}</dl>}
      </div>
      <div>
        {data?.jenis_surat.map(letter => (
          <details key={letter.kode} id={'syarat-' + letter.kode}>
            <summary><AppIcon name="file-check" aria-hidden="true" />{letter.nama}<AppIcon name="chevron-down" aria-hidden="true" /></summary>
            <ul>{letter.persyaratan.map(item => <li key={item}><AppIcon name="check-circle" aria-hidden="true" />{item}</li>)}</ul>
            <Link className="portal-cta" to="/app/surat/baru">Ajukan surat <AppIcon name="arrow-right" aria-hidden="true" /></Link>
          </details>
        ))}
      </div>
    </section>
  )
}
