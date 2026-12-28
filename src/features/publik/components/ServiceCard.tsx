import { AppIcon } from '@/components/icons'
import { ServiceIcon } from './ServiceIcon'
import type { Letter } from '../search'

export function ServiceCard({ letter }: { letter: Letter }) {
  return (
    <article className="letter">
      <ServiceIcon code={letter.kode} />
      <h3>{letter.nama}</h3>
      <p>{letter.deskripsi}</p>
      <button
        type="button"
        aria-label={'Lihat syarat ' + letter.nama}
        onClick={() => {
          const details = document.getElementById('syarat-' + letter.kode)
          if (details instanceof HTMLDetailsElement) {
            details.open = true
            details.querySelector('summary')?.focus({ preventScroll: true })
            details.scrollIntoView({ block: 'start' })
          }
        }}
      >
        Lihat syarat <AppIcon name="arrow-right" aria-hidden="true" />
      </button>
    </article>
  )
}
