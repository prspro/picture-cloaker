import { describe, expect, it } from 'vitest';
import { humanize, toSections } from '../../src/metadata/sections';
import { SECTION_ORDER } from '../../src/metadata/types';

const tag = (description: string, value: unknown = description) => ({ value, description });

const sampleTags = {
  file: { 'Image Width': tag('4000px', 4000) },
  exif: {
    Make: tag('TestCam'),
    Model: tag('X100'),
    DateTimeOriginal: tag('2024:05:06 07:08:09'),
    OffsetTimeOriginal: tag('+02:00'),
    ExposureTime: tag('1/250', [1, 250]),
    Orientation: tag('Rotate 90 CW', 6),
    GPSLatitude: tag('52.516667', [[52, 1], [31, 1], [0, 1]]),
    MakerNote: { value: new Array(64).fill(1), description: '[Raw maker note data]' },
    'undefined-59932': { value: 1, description: '1' },
  },
  gps: { Latitude: 52.516667, Longitude: 13.4 },
  xmp: { _raw: '<x:xmpmeta/>', CreatorTool: tag('Lightroom') },
  icc: { 'Profile Description': tag('Display P3') },
  Thumbnail: { Compression: tag('JPEG', 6) },
  thumbnail: { type: 'image/jpeg', image: new ArrayBuffer(2048), base64: 'AAAA', Compression: tag('JPEG', 6) },
  metadataRange: { start: 0, end: 10 },
  iptc: {},
};

describe('toSections', () => {
  const sections = toSections(sampleTags);
  const byId = Object.fromEntries(sections.map((s) => [s.id, s]));
  const labels = (id: string) => byId[id]?.items.map((i) => i.label) ?? [];

  it('returns only non-empty sections in the fixed order', () => {
    const ids = sections.map((s) => s.id);
    expect(ids).toEqual(SECTION_ORDER.filter((id) => ids.includes(id)));
    expect(ids).not.toContain('iptc'); // empty group
  });

  it('marks only location as sensitive', () => {
    expect(sections.filter((s) => s.sensitive).map((s) => s.id)).toEqual(['location']);
  });

  it('sorts EXIF tags into camera, date & time, capture, location, maker notes and other', () => {
    expect(labels('camera')).toEqual(['Camera make', 'Camera model']);
    expect(labels('dateTime')).toEqual(['Date taken', 'Time zone (taken)']);
    expect(labels('capture')).toEqual(['Exposure time']);
    expect(labels('location')).toEqual([
      'Latitude',
      'Latitude (decimal degrees)',
      'Longitude (decimal degrees)',
    ]);
    expect(labels('makerNotes')).toEqual(['Maker note (raw)']);
    expect(labels('otherExif')).toContain('Orientation');
  });

  it('shows maker notes and thumbnails as binary data', () => {
    expect(byId.makerNotes.items[0].value).toBe('binary data, 64 bytes');
    const thumb = byId.otherExif.items.find((i) => i.label === 'Embedded thumbnail');
    expect(thumb?.value).toBe('binary data, 2048 bytes');
  });

  it('skips duplicates and raw copies', () => {
    const keys = sections.flatMap((s) => s.items.map((i) => i.key));
    expect(keys).not.toContain('xmp:_raw');
    expect(keys).not.toContain('thumbnail:base64');
    expect(keys.some((k) => k.startsWith('Thumbnail:'))).toBe(false);
    expect(keys.some((k) => k.startsWith('metadataRange:'))).toBe(false);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('puts XMP, colour profile and file info in their own sections', () => {
    expect(labels('xmp')).toEqual(['Creator Tool']);
    expect(labels('colourProfile')).toEqual(['Profile Description']);
    expect(labels('file')).toEqual(['Image Width']);
  });

  it('returns no sections for empty input', () => {
    expect(toSections({})).toEqual([]);
  });
});

describe('humanize', () => {
  it('splits camel case', () => {
    expect(humanize('FocalPlaneXResolution')).toBe('Focal Plane X Resolution');
    expect(humanize('ISOSpeed')).toBe('ISO Speed');
  });

  it('names unknown tags by their hex id', () => {
    expect(humanize('undefined-59932')).toBe('Unknown tag 0xEA1C');
  });
});
