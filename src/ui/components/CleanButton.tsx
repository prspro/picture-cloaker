import { cleanPhoto } from '../../clean/clean-photo';
import { CleanError, type CleanCopy, type SourcePhoto } from '../../clean/types';
import { MESSAGES } from '../../messages';

/** Saves the clean copy with a normal browser download (research.md R10, spec FR-009). */
function download(copy: CleanCopy): void {
  const url = URL.createObjectURL(copy.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = copy.fileName;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Maps CleanError codes to the messages in contracts/ui.md. */
export function cleanErrorMessage(error: unknown): string {
  if (error instanceof CleanError) {
    if (error.code === 'decodeFailed') return MESSAGES.decodeFailed;
    if (error.code === 'tooLarge') return MESSAGES.tooLarge;
  }
  return MESSAGES.invalidJpeg;
}

interface CleanButtonProps {
  photo: SourcePhoto;
  busy: boolean;
  /** True while `photo` is still the photo on screen; stale results are dropped. */
  isCurrent: (photo: SourcePhoto) => boolean;
  onStart: (photo: SourcePhoto) => void;
  onDone: (photo: SourcePhoto) => void;
  onFailed: (photo: SourcePhoto, message: string) => void;
}

/** "Remove all metadata & download" (spec FR-009, FR-015). */
export function CleanButton({ photo, busy, isCurrent, onStart, onDone, onFailed }: CleanButtonProps) {
  const handleClick = async () => {
    onStart(photo);
    try {
      const copy = await cleanPhoto(photo);
      if (!isCurrent(photo)) return; // another photo was opened meanwhile: never download this one
      download(copy);
      onDone(photo);
    } catch (error) {
      if (isCurrent(photo)) onFailed(photo, cleanErrorMessage(error));
    }
  };

  return (
    <div className="panel-actions">
      <button
        type="button"
        className="btn btn-primary"
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy}
      >
        {busy ? 'Creating clean copy…' : 'Remove all metadata & download'}
      </button>
      <span className="note">Saves a new JPEG with no metadata. Your original is not changed.</span>
    </div>
  );
}
