import { useCallback, useReducer, useRef, type DragEvent } from 'react';
import { detectFormat } from './clean/detect';
import { LARGE_FILE_BYTES, type SourcePhoto } from './clean/types';
import { MESSAGES } from './messages';
import { readMetadata } from './metadata/read';
import { CleanButton } from './ui/components/CleanButton';
import { DropZone } from './ui/components/DropZone';
import { MetadataPanel } from './ui/components/MetadataPanel';
import { Preview } from './ui/components/Preview';
import { initialSession, sessionReducer, type SessionMessage } from './ui/state/session';

function MessageBox({ message }: { message: SessionMessage | null }) {
  if (!message) return null;
  return message.kind === 'error' ? (
    <p role="alert" className="message message-error">
      {message.text}
    </p>
  ) : (
    <p role="status" className="message message-info">
      {message.text}
    </p>
  );
}

export function App() {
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

  // Drop a photo anywhere on the page.
  const handleDragOver = (event: DragEvent) => {
    if (event.dataTransfer.types.includes('Files')) event.preventDefault();
  };
  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) void openFile(file);
  };

  const { status, photo, report, message } = state;
  const showWorkspace = (status === 'ready' || status === 'cleaning') && photo && report;

  return (
    <div className="app" onDragOver={handleDragOver} onDrop={handleDrop}>
      <header className="app-header">
        <h1>exif-edit</h1>
        {showWorkspace && <DropZone variant="button" onFile={(f) => void openFile(f)} />}
      </header>

      <main className="app-main">
        {showWorkspace ? (
          <div className="workspace">
            <aside>
              <Preview photo={photo} />
            </aside>
            <div className="panel">
              <MessageBox message={message} />
              <CleanButton
                photo={photo}
                busy={status === 'cleaning'}
                isCurrent={isCurrent}
                onStart={(p) => dispatch({ type: 'cleanStart', photo: p })}
                onDone={(p) => dispatch({ type: 'cleanDone', photo: p })}
                onFailed={(p, text) =>
                  dispatch({ type: 'cleanFailed', photo: p, message: { kind: 'error', text } })
                }
              />
              <MetadataPanel report={report} />
            </div>
          </div>
        ) : (
          <>
            <MessageBox message={message} />
            <DropZone
              variant="zone"
              busy={status === 'loading'}
              onFile={(f) => void openFile(f)}
            />
          </>
        )}
      </main>
    </div>
  );
}
