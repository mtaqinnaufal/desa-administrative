import type { IScannerControls } from '@zxing/browser'
import { readVerificationCode } from './qr'

interface CameraEvents {
  onReady: () => void
  onCode: (code: string) => void
  onInvalid: () => void
  onError: (message: string) => void
}

function cameraMessage(error: unknown) {
  switch (error instanceof Error || error instanceof DOMException ? error.name : '') {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Akses kamera diblokir. Periksa izin situs dan izin kamera untuk browser di pengaturan perangkat.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Kamera tidak ditemukan. Hubungkan kamera atau pilih gambar QR.'
    case 'NotReadableError':
    case 'AbortError':
      return 'Kamera belum dapat digunakan. Tutup aplikasi lain yang memakai kamera, lalu coba lagi.'
    default:
      return 'Pemindai tidak dapat dimulai. Coba lagi, pilih gambar QR, atau masukkan kode secara manual.'
  }
}

async function requestCamera() {
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    })
  } catch (error) {
    if (!(error instanceof DOMException && ['OverconstrainedError', 'NotFoundError'].includes(error.name)))
      throw error
    return navigator.mediaDevices.getUserMedia({ video: true, audio: false })
  }
}

export function startCamera(video: HTMLVideoElement, events: CameraEvents) {
  let closed = false
  let controls: IScannerControls | undefined
  let stream: MediaStream | undefined
  let timer: number | undefined

  function stop() {
    if (closed) return
    closed = true
    window.clearTimeout(timer)
    controls?.stop()
    stream?.getTracks().forEach((track) => track.stop())
    if (video.srcObject === stream) video.srcObject = null
  }

  function fail(message: string) {
    if (closed) return
    stop()
    events.onError(message)
  }

  async function start() {
    if (!window.isSecureContext)
      return fail('Kamera memerlukan HTTPS. Buka situs melalui HTTPS atau pilih gambar QR.')
    if (!navigator.mediaDevices?.getUserMedia)
      return fail('Browser ini tidak mendukung kamera. Pilih gambar QR atau gunakan browser lain.')
    const acquired = await requestCamera()
    if (closed) {
      acquired.getTracks().forEach((track) => track.stop())
      return
    }
    stream = acquired
    stream
      .getVideoTracks()
      .forEach((track) =>
        track.addEventListener('ended', () => fail('Kamera terputus. Coba lagi.'), { once: true }),
      )
    // Do not count the time spent answering the permission prompt as a playback failure.
    timer = window.setTimeout(
      () => fail('Pratinjau kamera belum siap. Tutup aplikasi kamera lain lalu coba lagi.'),
      12000,
    )
    video.muted = true
    video.playsInline = true
    video.srcObject = stream
    const [{ LetterQrReader }] = await Promise.all([import('./decoder'), video.play()])
    if (closed) return
    window.clearTimeout(timer)
    events.onReady()

    // ZXing retries blank, blurry or partial frames internally. Only its finalizer
    // reports a fatal decoding error. Exception names change in minified builds.
    controls = new LetterQrReader().scan(
      video,
      (result) => {
        if (closed || !result) return
        const code = readVerificationCode(result.getText())
        if (!code) {
          events.onInvalid()
          return
        }
        stop()
        events.onCode(code)
      },
      (error) => {
        if (error) fail('Gambar kamera tidak dapat dibaca. Coba lagi atau pilih gambar QR.')
      },
    )
    // The very first frame can complete synchronously inside scan().
    if (closed) controls.stop()
  }

  void start().catch((error) => fail(cameraMessage(error)))
  return stop
}
