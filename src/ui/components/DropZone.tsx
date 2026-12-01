import { useRef, useState, type ChangeEvent } from 'react';
import { MESSAGES } from '../../messages';

const ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

interface DropZoneProps {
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
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow choosing the same file again
    if (file) onFile(file);
  };

  const input = (
    <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={handleChange} />
  );
  const openPicker = () => inputRef.current?.click();

  if (variant === 'button') {
    return (
      <>
        {input}
        <button type="button" className="btn" onClick={openPicker}>
          Open photo…
        </button>
      </>
    );
  }

  return (
    <div
      className={`dropzone${isOver ? ' is-over' : ''}`}
      onDragEnter={() => setIsOver(true)}
      onDragLeave={() => setIsOver(false)}
      onDrop={() => setIsOver(false)}
    >
      {input}
      <p>Drop a JPEG, PNG or WebP photo here, or</p>
      <button type="button" className="btn btn-primary" onClick={openPicker} disabled={busy}>
        Choose a file
      </button>
      {busy && (
        <p role="status" className="note">
          Reading photo…
        </p>
      )}
      <p className="note">{MESSAGES.privacyNote}</p>
    </div>
  );
}
