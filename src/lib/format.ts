const WIB = 'Asia/Jakarta'

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: WIB,
})

const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: WIB,
})

export function formatTanggal(isoOrDate: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    const [year, month, day] = isoOrDate.split('-').map(Number)
    return dateFormatter.format(new Date(Date.UTC(year, month - 1, day, 12)))
  }
  const date = new Date(isoOrDate)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

export function formatTanggalJam(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return `${formatTanggal(iso)}, ${timeFormatter.format(date)} WIB`
}

export function formatJam(jam: number | null): string {
  if (jam === null || !Number.isFinite(jam)) return '—'
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(jam)} jam`
}

export function formatPersen(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '—'
  return `${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n)}%`
}

export function formatRupiah(n: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n)
}

export function formatAngka(n: number): string {
  return new Intl.NumberFormat('id-ID').format(n)
}

export function maskNama(nama: string): string {
  return nama
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((kata) => (kata.length <= 1 ? `${kata}*` : `${kata[0]}${'*'.repeat(kata.length - 1)}`))
    .join(' ')
}

export function todayWIB(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: WIB,
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}
