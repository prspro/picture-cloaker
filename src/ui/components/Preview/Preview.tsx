import type { SourcePhoto } from '../../../clean/types';
import styles from './Preview.module.sass';

export interface PreviewProps {
  photo: SourcePhoto;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Preview of the opened photo with name, format and size (spec FR-003). */
export function Preview({ photo }: PreviewProps) {
  return (
    <figure className={styles.preview}>
      <img className={styles.image} src={photo.previewUrl} alt={`Preview of ${photo.name}`} />
      <figcaption className={styles.caption}>
        {photo.name} · {photo.format.toUpperCase()} · {formatBytes(photo.size)}
      </figcaption>
    </figure>
  );
}
