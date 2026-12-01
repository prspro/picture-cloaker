// Types for opening a photo and producing its clean copy (data-model.md).

/** data-model.md `SourcePhoto.format` — detected from content, not the extension. */
export type SupportedFormat = 'jpeg' | 'png' | 'webp';

/** data-model.md `SourcePhoto` — the opened file. Never modified. */
export interface SourcePhoto {
  file: File;
  name: string;
  format: SupportedFormat;
  /** Bytes. Above LARGE_FILE_BYTES the user is warned. */
  size: number;
  /** `blob:` URL for the preview; revoked when the photo is replaced. */
  previewUrl: string;
}

/** data-model.md `SourcePhoto.size` — files above this get the "very large" warning. */
export const LARGE_FILE_BYTES = 50 * 1024 * 1024;

/** data-model.md `CleanCopy` — the downloaded, metadata-free JPEG. */
export interface CleanCopy {
  /** `image/jpeg`, pixels only, no APPn/COM segments. */
  blob: Blob;
  /** `<base>-clean.jpg` */
  fileName: string;
  width: number;
  height: number;
}

export type CleanErrorCode = 'decodeFailed' | 'tooLarge' | 'invalidJpeg';

/** Errors while producing a clean copy (contracts/core.md). */
export class CleanError extends Error {
  readonly code: CleanErrorCode;

  constructor(code: CleanErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'CleanError';
    this.code = code;
  }
}
