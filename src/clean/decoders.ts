// Decoder registry: format → pixels (contracts/core.md → Decoding, research.md R3/R5).
// Adding a format later (HEIC, DNG) means adding a decoder here and enabling it in detect.ts.
import { CleanError, type SupportedFormat } from './types';

export type Decoder = (file: Blob) => Promise<ImageBitmap>;

/** Fallback: decode through an <img> element, which applies orientation by default. */
async function decodeViaImageElement(file: Blob): Promise<ImageBitmap> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return await createImageBitmap(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Browser's built-in decoder, with stored orientation applied to the pixels. */
async function decodeWithBrowser(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    try {
      return await decodeViaImageElement(file);
    } catch {
      throw new CleanError('decodeFailed');
    }
  }
}

const DECODERS: Record<SupportedFormat, Decoder> = {
  jpeg: decodeWithBrowser,
  png: decodeWithBrowser,
  webp: decodeWithBrowser,
};

export function getDecoder(format: SupportedFormat): Decoder {
  return DECODERS[format];
}
