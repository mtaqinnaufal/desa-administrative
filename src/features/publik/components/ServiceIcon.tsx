import type { ReactNode } from 'react'
import type { SuratKode } from '@/types/domain'

const designs: Record<SuratKode, [string, string, ReactNode]> = {
  SKD: [
    '#e0f2fe',
    '#7dd3fc',
    <>
      <path d="M4 12 16 3l12 9v15H4Z" />
      <path fill="white" d="M13 27V17h6v10M2 13 16 3l14 10" />
      <circle cx="16" cy="11" r="1.5" />
    </>,
  ],
  SKU: [
    '#fef3c7',
    '#fbbf24',
    <>
      <path fill="white" d="M5 12h22v15H5z" />
      <path d="M3 12 6 5h20l3 7a4 4 0 0 1-8.5 0 4.5 4.5 0 0 1-9 0A4.25 4.25 0 0 1 3 12ZM9 27v-8h6v8m4-7h4" />
    </>,
  ],
  SKTM: [
    '#d1fae5',
    '#6ee7b7',
    <>
      <path d="M16 16 9 9a4.5 4.5 0 0 1 7-6 4.5 4.5 0 0 1 7 6Z" />
      <path fill="white" d="M3 18h10l4 3 9-5q5-1 3 4l-11 8H3ZM3 17h5v12H3z" />
      <path d="M13 22h5" />
    </>,
  ],
  SPN: [
    '#ffe4e6',
    '#fda4af',
    <>
      <circle cx="11" cy="19" r="8" />
      <circle cx="21" cy="19" r="8" fill="none" />
      <path d="m16 10-5-5 2-2h6l2 2z" />
    </>,
  ],
  SKL: [
    '#ffedd5',
    '#fdba74',
    <>
      <path d="M3 14h26a13 11 0 0 1-26 0Zm0 0A11 11 0 0 1 14 3v11" />
      <circle fill="white" cx="10" cy="26" r="3" />
      <circle fill="white" cx="22" cy="26" r="3" />
    </>,
  ],
  SKCK: [
    '#ede9fe',
    '#c4b5fd',
    <>
      <path d="M16 2 5 6v9q0 8 11 14 11-6 11-14V6Z" />
      <path fill="none" d="m10 15 4 4 8-9" />
    </>,
  ],
}

export function ServiceIcon({ code }: { code: string }) {
  const [background, fill, paths] = Object.hasOwn(designs, code)
    ? designs[code as SuratKode]
    : ['#d1fae5', 'white', <path d="M6 3h20v26H6zM10 12h12m-12 6h12" />]
  return (
    <span className="service-icon" style={{ background }} aria-hidden="true">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill={fill}
        stroke="#0f5132"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths}
      </svg>
    </span>
  )
}
