import { BrowserQRCodeReader } from '@zxing/browser'
import { DecodeHintType, type BinaryBitmap } from '@zxing/library'

// For a cropped, straight-on QR the ordinary finder can mislocate alignment
// patterns. Retry the same pixels as a standalone QR before waiting for a new frame.
export class LetterQrReader extends BrowserQRCodeReader {
  private readonly cropped = new BrowserQRCodeReader(new Map([[DecodeHintType.PURE_BARCODE, true]]))

  override decodeBitmap(bitmap: BinaryBitmap) {
    try {
      return super.decodeBitmap(bitmap)
    } catch (error) {
      try {
        return this.cropped.decodeBitmap(bitmap)
      } catch {
        // Preserve ZXing's retry/finalization decision for the original frame.
        throw error
      }
    }
  }
}
