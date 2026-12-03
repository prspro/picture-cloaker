import type { MetadataItem } from '../../../metadata/types';
import styles from './ItemRow.module.sass';

export interface ItemRowProps {
  item: MetadataItem;
}

/** One read-only metadata row: label — value (spec FR-008: no edit controls). */
export function ItemRow({ item }: ItemRowProps) {
  return (
    <div className={styles.item}>
      <dt className={styles.label}>{item.label}</dt>
      <dd className={styles.value}>{item.value}</dd>
    </div>
  );
}
