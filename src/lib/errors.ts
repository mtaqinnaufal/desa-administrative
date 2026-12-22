const FALLBACK_MESSAGE = 'Terjadi kesalahan. Silakan coba lagi.'

function errorText(error: unknown): string {
  if (typeof error === 'string') return error
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string') return message
  }
  return ''
}

export function extractErrorCode(error: unknown): string | null {
  const message = errorText(error)
  const match = message.match(/(?:^|\n)([A-Z][A-Z0-9_]+)\|/)
  return match?.[1] ?? null
}

export function extractErrorMessage(error: unknown): string {
  const message = errorText(error).trim()
  const delimiter = message.indexOf('|')
  if (delimiter >= 0) return message.slice(delimiter + 1).trim() || FALLBACK_MESSAGE

  const normalized = message.toLowerCase()
  if (/invalid login credentials|invalid_credentials|email not confirmed|wrong password|invalid password/.test(normalized)) {
    return 'Email atau kata sandi salah. Silakan periksa kembali.'
  }
  if (/failed to fetch|fetch failed|network request failed|network error|load failed|\boffline\b/.test(normalized)) {
    return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.'
  }
  if (normalized.includes('jwt expired') || normalized.includes('session expired')) {
    return 'Sesi Anda telah berakhir. Silakan masuk kembali.'
  }
  return FALLBACK_MESSAGE
}
