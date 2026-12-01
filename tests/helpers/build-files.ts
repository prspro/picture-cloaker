// Builds small synthetic JPEG / PNG / WebP files with known EXIF for unit tests
// (tests/fixtures/README.md). The image data is not decodable; the files are only parsed.

type TiffType = 2 | 3 | 4 | 5; // ASCII, SHORT, LONG, RATIONAL

export interface TiffEntry {
  tag: number;
  type: TiffType;
  /** ASCII: string. SHORT/LONG: numbers. RATIONAL: flat [num, den, num, den, ...]. */
  value: string | number[];
}

function encodeEntry(entry: TiffEntry): { bytes: Uint8Array; count: number } {
  if (entry.type === 2) {
    const text = new TextEncoder().encode(String(entry.value));
    const bytes = new Uint8Array(text.length + 1);
    bytes.set(text);
    return { bytes, count: bytes.length };
  }
  const values = entry.value as number[];
  const size = entry.type === 3 ? 2 : 4;
  const bytes = new Uint8Array(values.length * size);
  const view = new DataView(bytes.buffer);
  values.forEach((v, i) => {
    if (size === 2) view.setUint16(i * 2, v, true);
    else view.setUint32(i * 4, v, true);
  });
  return { bytes, count: entry.type === 5 ? values.length / 2 : values.length };
}

/** Little-endian TIFF block with IFD0 and optional Exif and GPS IFDs. */
export function buildTiff(ifd0: TiffEntry[], exif: TiffEntry[] = [], gps: TiffEntry[] = []): Uint8Array {
  const exifPointer: TiffEntry = { tag: 0x8769, type: 4, value: [0] };
  const gpsPointer: TiffEntry = { tag: 0x8825, type: 4, value: [0] };
  const first = [...ifd0];
  if (exif.length) first.push(exifPointer);
  if (gps.length) first.push(gpsPointer);
  const ifds = [first, exif, gps].filter((list) => list.length > 0);
  ifds.forEach((list) => list.sort((a, b) => a.tag - b.tag));

  const ifdSize = (list: TiffEntry[]) => 2 + list.length * 12 + 4;
  const offsets: number[] = [];
  let cursor = 8;
  for (const list of ifds) {
    offsets.push(cursor);
    cursor += ifdSize(list);
  }
  let next = 1;
  if (exif.length) exifPointer.value = [offsets[next++]];
  if (gps.length) gpsPointer.value = [offsets[next++]];

  const encoded = ifds.map((list) => list.map(encodeEntry));
  const dataSize = encoded
    .flat()
    .reduce((sum, e) => sum + (e.bytes.length > 4 ? e.bytes.length + (e.bytes.length % 2) : 0), 0);
  const out = new Uint8Array(cursor + dataSize);
  const view = new DataView(out.buffer);
  out.set([0x49, 0x49, 42, 0]);
  view.setUint32(4, 8, true);

  let dataPtr = cursor;
  ifds.forEach((list, i) => {
    let p = offsets[i];
    view.setUint16(p, list.length, true);
    p += 2;
    list.forEach((entry, j) => {
      const { bytes, count } = encoded[i][j];
      view.setUint16(p, entry.tag, true);
      view.setUint16(p + 2, entry.type, true);
      view.setUint32(p + 4, count, true);
      if (bytes.length <= 4) {
        out.set(bytes, p + 8);
      } else {
        view.setUint32(p + 8, dataPtr, true);
        out.set(bytes, dataPtr);
        dataPtr += bytes.length + (bytes.length % 2);
      }
      p += 12;
    });
    view.setUint32(p, 0, true); // no next IFD
  });
  return out;
}

/** Camera "TestCam X100", taken 2024-05-06 07:08:09, at 52°31'N 13°24'E. */
export function sampleTiff(): Uint8Array {
  return buildTiff(
    [
      { tag: 0x010f, type: 2, value: 'TestCam' },
      { tag: 0x0110, type: 2, value: 'X100' },
    ],
    [{ tag: 0x9003, type: 2, value: '2024:05:06 07:08:09' }],
    [
      { tag: 0x0001, type: 2, value: 'N' },
      { tag: 0x0002, type: 5, value: [52, 1, 31, 1, 0, 1] },
      { tag: 0x0003, type: 2, value: 'E' },
      { tag: 0x0004, type: 5, value: [13, 1, 24, 1, 0, 1] },
    ],
  );
}

export function concat(...parts: (Uint8Array | number[])[]): Uint8Array {
  const arrays = parts.map((p) => (p instanceof Uint8Array ? p : Uint8Array.from(p)));
  const out = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0));
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

// ---------- JPEG ----------

/** A JPEG marker segment: FF <marker> <length:2> <payload>. */
export function segment(marker: number, payload: Uint8Array | number[]): Uint8Array {
  const body = payload instanceof Uint8Array ? payload : Uint8Array.from(payload);
  const length = body.length + 2;
  return concat([0xff, marker, length >> 8, length & 0xff], body);
}

export const SOI = [0xff, 0xd8];
export const EOI = [0xff, 0xd9];
export const DQT = segment(0xdb, [0x00, ...new Array(64).fill(1)]);
export const SOF0 = segment(0xc0, [8, 0, 1, 0, 1, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
export const DHT = segment(0xc4, [0x00, 1, ...new Array(15).fill(0), 0]);
export const SOS = segment(0xda, [3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 0x3f, 0]);
/** Entropy-coded data including a stuffed FF00 and a restart marker. */
export const SCAN_DATA = [0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd0, 0x78];

export function exifApp1(tiff: Uint8Array): Uint8Array {
  return segment(0xe1, concat(ascii('Exif\0\0'), tiff));
}

export function buildJpeg(tiff: Uint8Array | null): Uint8Array {
  return concat(SOI, ...(tiff ? [exifApp1(tiff)] : []), DQT, SOF0, DHT, SOS, SCAN_DATA, EOI);
}

// ---------- PNG ----------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u32be(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

function pngChunk(type: string, data: Uint8Array | number[]): Uint8Array {
  const body = concat(ascii(type), data);
  return concat(u32be(body.length - 4), body, u32be(crc32(body)));
}

export function buildPng(tiff: Uint8Array | null): Uint8Array {
  return concat(
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    pngChunk('IHDR', [...u32be(1), ...u32be(1), 8, 2, 0, 0, 0]),
    ...(tiff ? [pngChunk('eXIf', tiff)] : []),
    pngChunk('IDAT', [0x78, 0x9c, 0x63, 0x60, 0x60, 0x60, 0, 0, 0, 4, 0, 1]),
    pngChunk('IEND', []),
  );
}

// ---------- WebP ----------

function u32le(n: number): number[] {
  return [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];
}

function riffChunk(type: string, data: Uint8Array | number[]): Uint8Array {
  const body = data instanceof Uint8Array ? data : Uint8Array.from(data);
  return concat(ascii(type), u32le(body.length), body, body.length % 2 ? [0] : []);
}

export function buildWebp(tiff: Uint8Array): Uint8Array {
  // VP8X: flags with the EXIF bit (0x08), canvas 1×1 (stored as width-1, height-1).
  const vp8x = riffChunk('VP8X', [0x08, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const exif = riffChunk('EXIF', tiff);
  const payload = concat(ascii('WEBP'), vp8x, exif);
  return concat(ascii('RIFF'), u32le(payload.length), payload);
}

/** Copies bytes into a standalone ArrayBuffer (what File.arrayBuffer() returns). */
export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.slice().buffer as ArrayBuffer;
}
