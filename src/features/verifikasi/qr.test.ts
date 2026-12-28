import { describe, expect, it } from 'vitest'
import { BinaryBitmap, HybridBinarizer, RGBLuminanceSource } from '@zxing/library'
import QRCode from 'qrcode'
import { LetterQrReader } from './decoder'
import { readVerificationCode } from './qr'

describe('kode verifikasi surat', () => {
  it('menerima kode langsung dan URL cetak tanpa membuka situs di QR', () => {
    expect(readVerificationCode(' vrf-abcd-1234 ')).toBe('VRF-ABCD-1234')
    expect(readVerificationCode('https://contoh.invalid/verifikasi/vrf-abcd-1234/?q=1')).toBe('VRF-ABCD-1234')
    expect(readVerificationCode('http://localhost:5173/verifikasi/VRF-ABCD-1234')).toBe('VRF-ABCD-1234')
  })

  it('menolak kode yang salah, rute lain, dan URL cacat', () => {
    for (const invalid of [
      'VRF-123',
      'LDS-SRT-2612-ABC234',
      'https://contoh.invalid/lacak/VRF-ABCD-1234',
      'https://contoh.invalid/verifikasi/%xx',
      'file:///verifikasi/VRF-ABCD-1234',
    ]) {
      expect(readVerificationCode(invalid)).toBeNull()
    }
  })

  it('membaca QR surat setelah mencoba bingkai kosong', () => {
    const reader = new LetterQrReader()
    const width = 384
    const pixels = new Uint8ClampedArray(width * width).fill(255)
    const frame = () => new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(pixels, width, width)))
    expect(() => reader.decodeBitmap(frame())).toThrow()
    const url = 'https://contoh.invalid/verifikasi/VRF-7K2M-9QXR'
    const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' })
    const coordinate = (px: number) => Math.floor((px * (modules.size + 6)) / width) - 3
    for (let py = 0; py < width; py++) {
      const y = coordinate(py)
      for (let px = 0; px < width; px++) {
        const x = coordinate(px)
        if (x >= 0 && y >= 0 && x < modules.size && y < modules.size && modules.get(y, x))
          pixels[py * width + px] = 0
      }
    }
    expect(readVerificationCode(reader.decodeBitmap(frame()).getText())).toBe('VRF-7K2M-9QXR')
  })
})
