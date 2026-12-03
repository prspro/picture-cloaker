import { MESSAGES } from '../../../messages';
import type { MetadataReport } from '../../../metadata/types';
import { Message } from '../Message';
import { SectionView } from '../SectionView';

export interface MetadataPanelProps {
  report: MetadataReport;
}

/** All metadata sections in order, plus "no metadata" and "partly unreadable" notes (FR-004, FR-007). */
export function MetadataPanel({ report }: MetadataPanelProps) {
  return (
    <>
      {report.problems.map((problem) => (
        <Message key={problem} kind="info">
          {problem}
        </Message>
      ))}
      {report.isEmpty && <Message kind="info">{MESSAGES.noMetadata}</Message>}
      {report.sections.map((section) => (
        <SectionView key={section.id} section={section} />
      ))}
    </>
  );
}
