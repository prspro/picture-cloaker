import type { MetadataItem } from '../../metadata/types';

/** One read-only metadata row: label — value (spec FR-008: no edit controls). */
export function ItemRow({ item }: { item: MetadataItem }) {
  return (
    <div className="item">
      <dt>{item.label}</dt>
      <dd>{item.value}</dd>
    </div>
  );
}
