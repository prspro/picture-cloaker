import { useCallback, useReducer, useRef, type DragEvent } from 'react';
import { detectFormat } from '../../clean/detect';
import { LARGE_FILE_BYTES, type SourcePhoto } from '../../clean/types';
import { MESSAGES } from '../../messages';
import { readMetadata } from '../../metadata/read';
import { initialSession, sessionReducer } from '../state/session';

/** Session state plus the open, drop and clean handlers the App layout needs. */
export function useApp() {
  const [state, dispatch] = useReducer(sessionReducer, initialSession);

  // The photo currently on screen, readable from async callbacks (stale-result checks).
  const currentPhoto = useRef<SourcePhoto | null>(null);
  // Preview URL of the current photo; revoked when replaced (data-model.md `SourcePhoto.previewUrl`).
  const previewUrl = useRef<string | null>(null);

  const setCurrent = (photo: SourcePhoto | null) => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = photo?.previewUrl ?? null;
    currentPhoto.current = photo;
  };

  const isCurrent = useCallback((photo: SourcePhoto) => currentPhoto.current === photo, []);

  /** Open flow (tasks T013, T021): detect → open → read metadata → ready. */
  const openFile = async (file: File) => {
    let format;
    try {
      format = detectFormat(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
    } catch {
      setCurrent(null);
      dispatch({ type: 'failed', message: { kind: 'error', text: MESSAGES.unreadableFile } });
      return;
    }
    if (!format) {
      setCurrent(null);
      dispatch({ type: 'failed', message: { kind: 'error', text: MESSAGES.unsupported } });
      return;
    }

    const photo: SourcePhoto = {
      file,
      name: file.name,
      format,
      size: file.size,
      previewUrl: URL.createObjectURL(file),
    };
    setCurrent(photo);
    dispatch({
      type: 'open',
      photo,
      message: file.size > LARGE_FILE_BYTES ? { kind: 'info', text: MESSAGES.largeFile } : null,
    });

    let buffer: ArrayBuffer;
    try {
      buffer = await file.arrayBuffer();
    } catch {
      if (!isCurrent(photo)) return;
      setCurrent(null);
      dispatch({ type: 'failed', message: { kind: 'error', text: MESSAGES.unreadableFile } });
      return;
    }
    const report = await readMetadata(buffer);
    if (isCurrent(photo)) dispatch({ type: 'loaded', photo, report });
  };

  const handleFile = (file: File) => void openFile(file);

  // Drop a photo anywhere on the page.
  const handleDragOver = (event: DragEvent) => {
    if (event.dataTransfer.types.includes('Files')) event.preventDefault();
  };
  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleCleanStart = (photo: SourcePhoto) => dispatch({ type: 'cleanStart', photo });
  const handleCleanDone = (photo: SourcePhoto) => dispatch({ type: 'cleanDone', photo });
  const handleCleanFailed = (photo: SourcePhoto, text: string) =>
    dispatch({ type: 'cleanFailed', photo, message: { kind: 'error', text } });

  return {
    state,
    isCurrent,
    handleFile,
    handleDragOver,
    handleDrop,
    handleCleanStart,
    handleCleanDone,
    handleCleanFailed,
  };
}
