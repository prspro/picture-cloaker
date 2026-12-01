import { describe, expect, it } from 'vitest';
import { stripJpegMetadata } from '../../src/clean/strip-jpeg';
import { CleanError } from '../../src/clean/types';
import {
  concat,
  DHT,
  DQT,
  EOI,
  exifApp1,
  SCAN_DATA,
  segment,
  SOF0,
  SOI,
  SOS,
  sampleTiff,
} from '../helpers/build-files';

const text = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

const APP0_JFIF = segment(0xe0, [...text('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
const APP1_XMP = segment(0xe1, text('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>'));
const APP2_ICC = segment(0xe2, [...text('ICC_PROFILE\0'), 1, 1, 0, 0, 0, 0]);
const APP13_IPTC = segment(0xed, text('Photoshop 3.0\0'));
const COM = segment(0xfe, text('secret comment'));
const DRI = segment(0xdd, [0, 4]);

/** Image segments only: what a clean JPEG must consist of. */
const CLEAN = concat(SOI, DQT, SOF0, DHT, DRI, SOS, SCAN_DATA, EOI);

const WITH_METADATA = concat(
  SOI,
  APP0_JFIF,
  exifApp1(sampleTiff()),
  APP1_XMP,
  APP2_ICC,
  APP13_IPTC,
  COM,
  DQT,
  SOF0,
  DHT,
  DRI,
  SOS,
  SCAN_DATA,
  EOI,
  text('trailing vendor data'),
);

function expectInvalid(bytes: Uint8Array) {
  try {
    stripJpegMetadata(bytes);
  } catch (error) {
    expect(error).toBeInstanceOf(CleanError);
    expect((error as CleanError).code).toBe('invalidJpeg');
    return;
  }
  throw new Error('expected stripJpegMetadata to throw');
}

describe('stripJpegMetadata', () => {
  it('removes APP0–APP15 and COM segments and anything after EOI', () => {
    expect(stripJpegMetadata(WITH_METADATA)).toEqual(CLEAN);
  });

  it('keeps an already clean JPEG unchanged', () => {
    expect(stripJpegMetadata(CLEAN)).toEqual(CLEAN);
  });

  it('is idempotent', () => {
    const once = stripJpegMetadata(WITH_METADATA);
    expect(stripJpegMetadata(once)).toEqual(once);
  });

  it('keeps entropy data with stuffed bytes and restart markers intact', () => {
    const out = stripJpegMetadata(WITH_METADATA);
    const scanStart = out.length - 2 - SCAN_DATA.length;
    expect(Array.from(out.subarray(scanStart, out.length - 2))).toEqual(SCAN_DATA);
  });

  it('keeps metadata segments that appear between scans out of the output', () => {
    const progressive = concat(SOI, DQT, SOF0, DHT, SOS, [1, 2], COM, DHT, SOS, [3, 4], EOI);
    expect(stripJpegMetadata(progressive)).toEqual(
      concat(SOI, DQT, SOF0, DHT, SOS, [1, 2], DHT, SOS, [3, 4], EOI),
    );
  });

  it('rejects input without SOI', () => {
    expectInvalid(concat(DQT, SOF0, SOS, SCAN_DATA, EOI));
  });

  it('rejects truncated input', () => {
    expectInvalid(WITH_METADATA.subarray(0, 40));
    expectInvalid(concat(SOI, DQT, SOF0, DHT, SOS, SCAN_DATA)); // no EOI
  });

  it('rejects a scan without a frame header', () => {
    expectInvalid(concat(SOI, DQT, SOS, SCAN_DATA, EOI));
  });

  it('rejects EOI before any scan', () => {
    expectInvalid(concat(SOI, DQT, SOF0, EOI));
  });

  it('rejects a segment whose length runs past the end', () => {
    expectInvalid(concat(SOI, [0xff, 0xe1, 0x7f, 0xff, 1, 2, 3]));
  });
});
