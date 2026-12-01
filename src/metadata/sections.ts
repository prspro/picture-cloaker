// Groups ExifReader output into display sections (research.md R6, contracts/core.md).
import { formatValue } from './format';
import {
  SECTION_LABELS,
  SECTION_ORDER,
  type MetadataItem,
  type MetadataSection,
  type SectionId,
} from './types';

/** Where each ExifReader group goes. 'exif' tags are split further by tag name. */
const GROUP_SECTION: Record<string, SectionId | 'exif'> = {
  exif: 'exif',
  gps: 'location',
  makerNotes: 'makerNotes',
  xmp: 'xmp',
  iptc: 'iptc',
  photoshop: 'iptc', // IPTC is stored inside the Photoshop block
  icc: 'colourProfile',
  thumbnail: 'otherExif',
  mpf: 'otherExif',
  pngText: 'otherExif',
  composite: 'capture',
  file: 'file',
  jfif: 'file',
  pngFile: 'file',
  png: 'file',
  riff: 'file',
  gif: 'file',
};

/** Groups that duplicate others or are not metadata. */
const SKIP_GROUPS = new Set(['Thumbnail', 'metadataRange']);

/** Keys inside groups that duplicate other data. */
const SKIP_KEYS: Record<string, Set<string>> = {
  xmp: new Set(['_raw']),
  thumbnail: new Set(['base64', 'type']),
};

const CAMERA_TAGS = new Set([
  'Make',
  'Model',
  'LensMake',
  'LensModel',
  'LensSpecification',
  'LensSerialNumber',
  'BodySerialNumber',
  'CameraOwnerName',
  'Software',
  'HostComputer',
  'UniqueCameraModel',
  'ImageUniqueID',
]);

const CAPTURE_TAGS = new Set([
  'ExposureTime',
  'FNumber',
  'ExposureProgram',
  'ISOSpeedRatings',
  'PhotographicSensitivity',
  'SensitivityType',
  'RecommendedExposureIndex',
  'ShutterSpeedValue',
  'ApertureValue',
  'BrightnessValue',
  'ExposureBiasValue',
  'MaxApertureValue',
  'SubjectDistance',
  'SubjectDistanceRange',
  'SubjectArea',
  'SubjectLocation',
  'MeteringMode',
  'LightSource',
  'Flash',
  'FlashEnergy',
  'FocalLength',
  'FocalLengthIn35mmFilm',
  'ExposureMode',
  'ExposureIndex',
  'WhiteBalance',
  'DigitalZoomRatio',
  'SceneCaptureType',
  'SceneType',
  'SensingMethod',
  'GainControl',
  'Contrast',
  'Saturation',
  'Sharpness',
  'CustomRendered',
  'CompositeImage',
  'FocalPlaneXResolution',
  'FocalPlaneYResolution',
  'FocalPlaneResolutionUnit',
]);

const LABEL_OVERRIDES: Record<string, string> = {
  DateTimeOriginal: 'Date taken',
  DateTimeDigitized: 'Date digitized',
  DateTime: 'Date modified',
  OffsetTimeOriginal: 'Time zone (taken)',
  OffsetTimeDigitized: 'Time zone (digitized)',
  OffsetTime: 'Time zone (modified)',
  Make: 'Camera make',
  Model: 'Camera model',
  LensMake: 'Lens make',
  LensModel: 'Lens model',
  BodySerialNumber: 'Camera serial number',
  LensSerialNumber: 'Lens serial number',
  CameraOwnerName: 'Camera owner',
  ExposureTime: 'Exposure time',
  FNumber: 'Aperture (f-number)',
  ISOSpeedRatings: 'ISO',
  PhotographicSensitivity: 'ISO',
  FocalLengthIn35mmFilm: 'Focal length (35 mm equivalent)',
  GPSLatitude: 'Latitude',
  GPSLongitude: 'Longitude',
  GPSAltitude: 'Altitude',
  GPSLatitudeRef: 'Latitude reference',
  GPSLongitudeRef: 'Longitude reference',
  GPSAltitudeRef: 'Altitude reference',
  GPSTimeStamp: 'GPS time',
  GPSDateStamp: 'GPS date',
  MakerNote: 'Maker note (raw)',
};

/** Labels for the computed values of the `gps` group. */
const GPS_GROUP_LABELS: Record<string, string> = {
  Latitude: 'Latitude (decimal degrees)',
  Longitude: 'Longitude (decimal degrees)',
  Altitude: 'Altitude (metres)',
};

/** "DateTimeOriginal" → "Date Time Original"; "undefined-37394" → "Unknown tag 0x9212". */
export function humanize(name: string): string {
  const unknown = /^undefined-(\d+)$/.exec(name);
  if (unknown) {
    return `Unknown tag 0x${Number(unknown[1]).toString(16).toUpperCase().padStart(4, '0')}`;
  }
  const words = name
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function labelFor(group: string, name: string): string {
  if (group === 'gps' && GPS_GROUP_LABELS[name]) return GPS_GROUP_LABELS[name];
  if (group === 'thumbnail') {
    return name === 'image' ? 'Embedded thumbnail' : `Thumbnail: ${humanize(name)}`;
  }
  return LABEL_OVERRIDES[name] ?? humanize(name);
}

function exifSection(name: string): SectionId {
  if (name.startsWith('GPS')) return 'location';
  if (name === 'MakerNote') return 'makerNotes';
  if (CAMERA_TAGS.has(name)) return 'camera';
  if (/^(DateTime|OffsetTime|SubSecTime)/.test(name)) return 'dateTime';
  if (CAPTURE_TAGS.has(name)) return 'capture';
  return 'otherExif';
}

function isGroup(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Builds data-model.md `MetadataReport.sections` from ExifReader's expanded output:
 * only non-empty sections, in SECTION_ORDER; data-model.md `MetadataSection.sensitive` set for
 * location; data-model.md `MetadataItem.key` unique (`${group}:${tagName}`).
 */
export function toSections(tags: Record<string, unknown>): MetadataSection[] {
  const buckets = new Map<SectionId, MetadataItem[]>();
  const seen = new Set<string>();

  for (const [group, groupTags] of Object.entries(tags)) {
    if (SKIP_GROUPS.has(group) || !isGroup(groupTags)) continue;
    const target = GROUP_SECTION[group] ?? 'otherExif';
    const skip = SKIP_KEYS[group];

    for (const [name, tag] of Object.entries(groupTags)) {
      if (tag === undefined || skip?.has(name)) continue;
      const key = `${group}:${name}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const section = target === 'exif' ? exifSection(name) : target;
      const item: MetadataItem = {
        key,
        label: labelFor(group, name),
        value: formatValue(tag) || '(empty)',
      };
      const list = buckets.get(section);
      if (list) list.push(item);
      else buckets.set(section, [item]);
    }
  }

  return SECTION_ORDER.filter((id) => buckets.has(id)).map((id) => ({
    id,
    label: SECTION_LABELS[id],
    sensitive: id === 'location',
    items: buckets.get(id)!,
  }));
}
