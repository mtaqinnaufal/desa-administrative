import type { LayananPublik } from './data'

export type Letter = LayananPublik['jenis_surat'][number]

export function validReceipt(code: string) {
  return /^LDS-(SRT|ADU|BNS|ASET)-\d{4}-[A-HJ-NP-Z2-9]{6}$/.test(code)
}

export function filterLetters(letters: Letter[], term: string) {
  const words = term.trim().toLowerCase().split(/\s+/)
  return letters.filter(({ kode, nama, deskripsi }) => {
    const text = [kode, nama, deskripsi].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  })
}
