import { expect, it } from 'vitest'
import { filterLetters, validReceipt } from './search'

const letters = [{ kode: 'SKU', nama: 'Surat Keterangan Usaha', deskripsi: 'Untuk warga', persyaratan: [] }]

it('mencari surat berdasarkan kode, nama, dan deskripsi', () => {
  for (const term of ['sKu', 'usaha   surat', ' warga ', '']) expect(filterLetters(letters, term)).toEqual(letters)
  expect(filterLetters(letters, 'domisili')).toEqual([])
})

it('memeriksa format resi lengkap untuk empat modul', () => {
  for (const module of ['SRT', 'ADU', 'BNS', 'ASET']) expect(validReceipt(`LDS-${module}-2612-ABC234`)).toBe(true)
  for (const code of ['SRT-1234', 'LDS-ADU-2612-AIO123', 'LDS-AS-2612-ABC234']) expect(validReceipt(code)).toBe(false)
})
