import clsx from 'clsx';
import { MESSAGES } from '../../../messages';
import { Button } from '../Button';
import styles from './DropZone.module.sass';
import { useDropZone } from './useDropZone';

const ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

export interface DropZoneProps {
  onFile: (file: File) => void;
  /** 'zone': large drop area (empty/loading/error). 'button': compact header button (ready). */
  variant: 'zone' | 'button';
  busy?: boolean;
}

/**
 * File picker plus drop target (contracts/ui.md → States). Dropping is handled by the app root
 * so a photo can be dropped anywhere; this zone only shows the drag highlight.
 */
export function DropZone({ onFile, variant, busy = false }: DropZoneProps) {
  const { inputRef, isOver, handleChange, openPicker, dragHandlers } = useDropZone(onFile);

  const input = (
    <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={handleChange} />
  );

  if (variant === 'button') {
    return (
      <>
        {input}
        <Button onClick={openPicker}>Open photo…</Button>
      </>
    );
  }

  return (
    <div className={clsx(styles.dropzone, isOver && styles.isOver)} {...dragHandlers}>
      {input}
      <p className={styles.text}>Drop a JPEG, PNG or WebP photo here, or</p>
      <Button variant="primary" onClick={openPicker} disabled={busy}>
        Choose a file
      </Button>
      {busy && (
        <p role="status" className={styles.note}>
          Reading photo…
        </p>
      )}
      <p className={styles.note}>{MESSAGES.privacyNote}</p>
    </div>
  );
}
