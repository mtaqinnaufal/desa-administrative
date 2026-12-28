export const verificationCodePattern = /^VRF-[A-Z0-9]{4}-[A-Z0-9]{4}$/

// Printed letters encode buildVerifikasiUrl(). Only use the code, never open a scanned URL.
export function readVerificationCode(payload: string): string | null {
  const text = payload.trim()
  if (verificationCodePattern.test(text.toUpperCase())) return text.toUpperCase()
  try {
    const url = new URL(text)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    const match = /^\/verifikasi\/([^/]+)\/?$/i.exec(url.pathname)
    if (!match) return null
    const code = decodeURIComponent(match[1]).toUpperCase()
    return verificationCodePattern.test(code) ? code : null
  } catch {
    return null
  }
}

export async function readQrImage(file: File): Promise<string | null> {
  const src = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = src
    const [{ LetterQrReader }] = await Promise.all([import('./decoder'), image.decode()])
    const scale = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas tidak tersedia')
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return readVerificationCode(new LetterQrReader().decodeFromCanvas(canvas).getText())
  } finally {
    URL.revokeObjectURL(src)
  }
}
