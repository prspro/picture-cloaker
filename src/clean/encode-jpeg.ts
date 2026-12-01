// Pixels → JPEG via <canvas> (contracts/core.md → Encoding, research.md R3).
import { CleanError } from './types';

export const JPEG_QUALITY = 0.95;

/**
 * Draws the bitmap on a white canvas of the same size (so data-model.md `CleanCopy.width` /
 * `CleanCopy.height` equal the oriented image) and encodes it as JPEG. The canvas holds only
 * pixels, so no metadata from the original file can reach the output.
 */
export async function encodeJpeg(
  bitmap: ImageBitmap,
  quality: number = JPEG_QUALITY,
): Promise<Uint8Array> {
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new CleanError('tooLarge');
    ctx.fillStyle = '#ffffff'; // transparent areas become white
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    );
    // Browsers return null (or throw) when the canvas exceeds device limits.
    if (!blob) throw new CleanError('tooLarge');
    return new Uint8Array(await blob.arrayBuffer());
  } catch (error) {
    throw error instanceof CleanError ? error : new CleanError('tooLarge');
  } finally {
    // Release canvas memory early (matters on phones).
    canvas.width = 0;
    canvas.height = 0;
  }
}
