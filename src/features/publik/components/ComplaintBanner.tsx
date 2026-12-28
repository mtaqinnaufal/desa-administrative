import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/icons'
import { Reveal } from '@/components/ui'

export function ComplaintBanner() {
  return (
    <Reveal>
      <section className="complaint" id="pengaduan" tabIndex={-1} aria-labelledby="complaint-heading">
        <div>
          <h2 id="complaint-heading">Punya Ide, Masukan, atau Keluhan Lingkungan?</h2>
          <ol>
            {['Tulis laporan', 'Verifikasi', 'Tindak lanjut', 'Selesai'].map((label, i) => (
              <li key={label}>
                <span>{i + 1}</span>
                {label}
              </li>
            ))}
          </ol>
          <Link className="portal-cta" to="/app/pengaduan/baru">
            Buat Pengaduan <AppIcon name="arrow-right" aria-hidden="true" />
          </Link>
        </div>
        <svg
          aria-hidden="true"
          viewBox="0 0 240 180"
          fill="none"
          stroke="#0f5132"
          strokeWidth="5"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <circle cx="111" cy="90" r="85" stroke="none" fill="#fde68a" />
          <g transform="rotate(-20 120 90)">
            <path d="M61 100h26l8 53H68Z" fill="#11976b" />
            <rect x="36" y="66" width="60" height="46" rx="14" fill="#fff" />
            <path d="m85 66 77-30v106l-77-30Z" fill="#ffb938" />
            <ellipse cx="162" cy="89" rx="16" ry="55" fill="#fff7ed" />
            <path d="M148 72q19 12 1 32" fill="#fd8562" />
            <path d="M194 88h24m-29-27 16-9m-16 64 16 9M55 80h12m-12 15h12" />
          </g>
        </svg>
      </section>
    </Reveal>
  )
}
