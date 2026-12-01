import { MESSAGES } from '../../messages';
import type { MetadataReport } from '../../metadata/types';
import { SectionView } from './SectionView';

/** All metadata sections in order, plus "no metadata" and "partly unreadable" notes (FR-004, FR-007). */
export function MetadataPanel({ report }: { report: MetadataReport }) {
  return (
    <>
      {report.problems.map((problem) => (
        <p key={problem} role="status" className="message message-info">
          {problem}
        </p>
      ))}
      {report.isEmpty && (
        <p role="status" className="message message-info">
          {MESSAGES.noMetadata}
        </p>
      )}
      {report.sections.map((section) => (
        <SectionView key={section.id} section={section} />
      ))}
    </>
  );
}
