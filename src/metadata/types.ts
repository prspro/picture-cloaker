// Types for presenting metadata (data-model.md).

/** data-model.md `MetadataSection.id`, in display order. */
export const SECTION_ORDER = [
  'location',
  'camera',
  'dateTime',
  'capture',
  'otherExif',
  'makerNotes',
  'xmp',
  'iptc',
  'colourProfile',
  'file',
] as const;

export type SectionId = (typeof SECTION_ORDER)[number];

export const SECTION_LABELS: Record<SectionId, string> = {
  location: 'Location',
  camera: 'Camera',
  dateTime: 'Date & time',
  capture: 'Capture settings',
  otherExif: 'Other metadata',
  makerNotes: 'Maker notes',
  xmp: 'XMP',
  iptc: 'IPTC',
  colourProfile: 'Colour profile',
  file: 'File',
};

/** data-model.md `MetadataItem`. */
export interface MetadataItem {
  /** `${group}:${tagName}`, unique within a report. */
  key: string;
  label: string;
  /** Display text, or "binary data, N bytes". */
  value: string;
}

/** data-model.md `MetadataSection`. */
export interface MetadataSection {
  id: SectionId;
  label: string;
  /** True only for `location`. */
  sensitive: boolean;
  items: MetadataItem[];
}

/** data-model.md `MetadataReport`. */
export interface MetadataReport {
  /** Only non-empty sections, in SECTION_ORDER. */
  sections: MetadataSection[];
  /** True when nothing but basic file information was found. */
  isEmpty: boolean;
  /** Human-readable reading problems. */
  problems: string[];
}
