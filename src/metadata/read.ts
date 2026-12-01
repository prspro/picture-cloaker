// Reads all metadata from a photo with ExifReader (contracts/core.md → Reading metadata).
import ExifReader from 'exifreader';
import { MESSAGES } from '../messages';
import { toSections } from './sections';
import type { MetadataReport } from './types';

/**
 * Reads EXIF, GPS, maker notes, XMP, IPTC, ICC and file information. Never rejects: on a reader
 * error the report is returned with whatever could be grouped plus a problem message.
 */
export async function readMetadata(buffer: ArrayBuffer): Promise<MetadataReport> {
  const problems: string[] = [];
  let tags: Record<string, unknown> = {};

  try {
    const result = await ExifReader.load(buffer, {
      expanded: true,
      includeUnknown: true,
      async: true,
    });
    tags = result as unknown as Record<string, unknown>;
  } catch (error) {
    // "No metadata" is a normal outcome, not a problem.
    if (!(error instanceof ExifReader.errors.MetadataMissingError)) {
      problems.push(MESSAGES.someMetadataUnreadable);
    }
  }

  let sections: MetadataReport['sections'] = [];
  try {
    sections = toSections(tags);
  } catch {
    problems.push(MESSAGES.someMetadataUnreadable);
  }

  return {
    sections,
    // Basic file information alone does not count as metadata (FR-007).
    isEmpty: sections.every((section) => section.id === 'file'),
    problems: [...new Set(problems)],
  };
}
