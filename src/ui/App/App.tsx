import { CleanButton } from '../components/CleanButton';
import { DropZone } from '../components/DropZone';
import { Message } from '../components/Message';
import { MetadataPanel } from '../components/MetadataPanel';
import { Preview } from '../components/Preview';
import styles from './App.module.sass';
import { useApp } from './useApp';

export function App() {
  const {
    state,
    isCurrent,
    handleFile,
    handleDragOver,
    handleDrop,
    handleCleanStart,
    handleCleanDone,
    handleCleanFailed,
  } = useApp();

  const { status, photo, report, message } = state;
  const showWorkspace = (status === 'ready' || status === 'cleaning') && photo && report;
  const messageBox = message && <Message kind={message.kind}>{message.text}</Message>;

  return (
    <div className={styles.app} onDragOver={handleDragOver} onDrop={handleDrop}>
      <header className={styles.header}>
        <h1 className={styles.title}>exif-edit</h1>
        {showWorkspace && <DropZone variant="button" onFile={handleFile} />}
      </header>

      <main className={styles.main}>
        {showWorkspace ? (
          <div className={styles.workspace}>
            <aside>
              <Preview photo={photo} />
            </aside>
            <div className={styles.panel}>
              {messageBox}
              <CleanButton
                photo={photo}
                busy={status === 'cleaning'}
                isCurrent={isCurrent}
                onStart={handleCleanStart}
                onDone={handleCleanDone}
                onFailed={handleCleanFailed}
              />
              <MetadataPanel report={report} />
            </div>
          </div>
        ) : (
          <>
            {messageBox}
            <DropZone variant="zone" busy={status === 'loading'} onFile={handleFile} />
          </>
        )}
      </main>
    </div>
  );
}
