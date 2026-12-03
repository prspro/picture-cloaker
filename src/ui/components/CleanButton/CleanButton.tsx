import type { SourcePhoto } from '../../../clean/types';
import { Button } from '../Button';
import styles from './CleanButton.module.sass';
import { useCleanButton } from './useCleanButton';

export interface CleanButtonProps {
  photo: SourcePhoto;
  busy: boolean;
  /** True while `photo` is still the photo on screen; stale results are dropped. */
  isCurrent: (photo: SourcePhoto) => boolean;
  onStart: (photo: SourcePhoto) => void;
  onDone: (photo: SourcePhoto) => void;
  onFailed: (photo: SourcePhoto, message: string) => void;
}

/** "Remove all metadata & download" (spec FR-009, FR-015). */
export function CleanButton({ busy, ...options }: CleanButtonProps) {
  const { handleClick } = useCleanButton(options);

  return (
    <div className={styles.actions}>
      <Button variant="primary" onClick={handleClick} disabled={busy} aria-busy={busy}>
        {busy ? 'Creating clean copy…' : 'Remove all metadata & download'}
      </Button>
      <span className={styles.note}>
        Saves a new JPEG with no metadata. Your original is not changed.
      </span>
    </div>
  );
}
