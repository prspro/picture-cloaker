import { describe, expect, it } from 'vitest';
import { detectFormat } from '../../src/clean/detect';

const bytes = (...values: number[]) => new Uint8Array(values);
const text = (s: string) => new TextEncoder().encode(s);

describe('detectFormat', () => {
  it('detects JPEG', () => {
    expect(detectFormat(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10))).toBe('jpeg');
  });

  it('detects PNG', () => {
    expect(detectFormat(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0))).toBe('png');
  });

  it('detects WebP', () => {
    const header = new Uint8Array(16);
    header.set(text('RIFF'), 0);
    header.set(text('WEBP'), 8);
    expect(detectFormat(header)).toBe('webp');
  });

  it('rejects HEIC', () => {
    const heic = new Uint8Array(16);
    heic.set(text('ftypheic'), 4);
    expect(detectFormat(heic)).toBeNull();
  });

  it('rejects other RIFF files (e.g. WAV)', () => {
    const wav = new Uint8Array(16);
    wav.set(text('RIFF'), 0);
    wav.set(text('WAVE'), 8);
    expect(detectFormat(wav)).toBeNull();
  });

  it('rejects text and empty input', () => {
    expect(detectFormat(text('hello, world'))).toBeNull();
    expect(detectFormat(new Uint8Array(0))).toBeNull();
  });

  it('does not accept a truncated PNG signature', () => {
    expect(detectFormat(bytes(0x89, 0x50, 0x4e, 0x47))).toBeNull();
  });
});
