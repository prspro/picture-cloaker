import clsx from 'clsx';
import { useId, useState } from 'react';
import type { MetadataSection } from '../../../metadata/types';
import { ItemRow } from '../ItemRow';
import styles from './SectionView.module.sass';

export interface SectionViewProps {
  section: MetadataSection;
}

/**
 * Collapsible metadata section (contracts/ui.md → Layout, Accessibility). The location section is
 * expanded by default and marked "sensitive" in text, not only by colour (spec FR-006).
 */
export function SectionView({ section }: SectionViewProps) {
  const [expanded, setExpanded] = useState(section.sensitive);
  const contentId = useId();
  const count = section.items.length;

  return (
    <section className={clsx(styles.section, section.sensitive && styles.isSensitive)}>
      <h2 className={styles.title}>
        <button
          type="button"
          className={styles.header}
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((open) => !open)}
        >
          <span className={styles.chevron} aria-hidden="true">
            {expanded ? '▾' : '▸'}
          </span>
          {section.label}
          {section.sensitive && <span className={styles.badge}>⚠ sensitive</span>}
          <span className={styles.count}>
            {count} {count === 1 ? 'item' : 'items'}
          </span>
        </button>
      </h2>
      <dl className={styles.items} id={contentId} hidden={!expanded}>
        {section.items.map((item) => (
          <ItemRow key={item.key} item={item} />
        ))}
      </dl>
    </section>
  );
}
