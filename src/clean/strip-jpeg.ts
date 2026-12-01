// Removes every metadata segment from a JPEG (contracts/core.md → Stripping, research.md R4).
import { CleanError } from './types';

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;
const COM = 0xfe;

const isApp = (m: number) => m >= 0xe0 && m <= 0xef;
const isRst = (m: number) => m >= 0xd0 && m <= 0xd7;
/** Start-of-frame markers (C0–CF except DHT C4, JPG C8, DAC CC). */
const isSof = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;

function invalid(reason: string): never {
  throw new CleanError('invalidJpeg', `Invalid JPEG: ${reason}`);
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

/**
 * Returns a copy of `jpeg` that keeps only what is needed to decode the image — SOI, tables
 * (DQT, DHT, DRI, …), SOFn, SOS + entropy-coded data, EOI — and drops all APP0–APP15 and COM
 * segments plus anything after EOI. This guarantees data-model.md `CleanCopy.blob` contains no
 * metadata segment. Throws CleanError('invalidJpeg') for malformed input. Idempotent.
 */
export function stripJpegMetadata(jpeg: Uint8Array): Uint8Array<ArrayBuffer> {
  const len = jpeg.length;
  if (len < 4 || jpeg[0] !== 0xff || jpeg[1] !== SOI) invalid('missing SOI');

  const parts: Uint8Array[] = [Uint8Array.of(0xff, SOI)];
  let pos = 2;
  let sawFrame = false;
  let sawScan = false;
  let inEntropy = false;

  while (pos < len) {
    if (inEntropy) {
      // Copy entropy-coded data up to the next real marker (skip FF00 stuffing and RSTn).
      let i = pos;
      while (i < len) {
        if (jpeg[i] === 0xff) {
          if (i + 1 >= len) invalid('truncated scan data');
          const next = jpeg[i + 1];
          if (next === 0x00 || isRst(next)) {
            i += 2;
            continue;
          }
          if (next === 0xff) {
            i += 1; // fill byte
            continue;
          }
          break;
        }
        i += 1;
      }
      if (i >= len) invalid('missing EOI');
      parts.push(jpeg.subarray(pos, i));
      pos = i;
      inEntropy = false;
      continue;
    }

    if (jpeg[pos] !== 0xff) invalid(`expected marker at ${pos}`);
    let m = pos + 1;
    while (m < len && jpeg[m] === 0xff) m += 1; // skip fill bytes
    if (m >= len) invalid('truncated marker');
    const marker = jpeg[m];

    if (marker === EOI) {
      if (!sawScan) invalid('EOI before any scan');
      parts.push(Uint8Array.of(0xff, EOI));
      return concat(parts); // anything after EOI (e.g. vendor trailers) is dropped
    }
    if (marker === SOI || marker === 0x00) invalid(`unexpected marker 0x${marker.toString(16)}`);
    if (marker === 0x01 || isRst(marker)) {
      parts.push(Uint8Array.of(0xff, marker)); // standalone markers without length
      pos = m + 1;
      continue;
    }

    if (m + 2 >= len) invalid('truncated segment length');
    const segmentLength = (jpeg[m + 1] << 8) | jpeg[m + 2];
    const end = m + 1 + segmentLength;
    if (segmentLength < 2 || end > len) invalid('segment length out of range');

    if (!isApp(marker) && marker !== COM) {
      if (marker === SOS && !sawFrame) invalid('SOS before frame header');
      if (isSof(marker)) sawFrame = true;
      parts.push(Uint8Array.of(0xff, marker), jpeg.subarray(m + 1, end));
    }
    pos = end;

    if (marker === SOS) {
      sawScan = true;
      inEntropy = true;
    }
  }

  return invalid('missing EOI');
}
