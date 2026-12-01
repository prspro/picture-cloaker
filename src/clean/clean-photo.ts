// Decode → encode → strip (contracts/core.md → Orchestration, File naming).
import { getDecoder } from './decoders';
import { encodeJpeg } from './encode-jpeg';
import { stripJpegMetadata } from './strip-jpeg';
import type { CleanCopy, SourcePhoto } from './types';

/**
 * data-model.md `CleanCopy.fileName`: original name without its extension + "-clean.jpg".
 * `IMG_0042.png` → `IMG_0042-clean.jpg`; `photo` → `photo-clean.jpg`.
 */
export function cleanFileName(original: string): string {
  const base = original.trim().replace(/\.[^./\\]*$/, '');
  return `${base || 'photo'}-clean.jpg`;
}

/**
 * Produces the metadata-free JPEG copy. The output is built only from canvas pixels — no byte of
 * the original file is copied into it (constitution Principle IV). Rejects with CleanError.
 */
export async function cleanPhoto(photo: SourcePhoto): Promise<CleanCopy> {
  const bitmap = await getDecoder(photo.format)(photo.file);
  const { width, height } = bitmap;
  let jpeg: Uint8Array;
  try {
    jpeg = await encodeJpeg(bitmap);
  } finally {
    bitmap.close();
  }
  const clean = stripJpegMetadata(jpeg);
  return {
    blob: new Blob([clean], { type: 'image/jpeg' }),
    fileName: cleanFileName(photo.name),
    width,
    height,
  };
}
