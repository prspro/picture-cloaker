import { describe, expect, it } from 'vitest';
import { binaryText, formatValue } from '../../src/metadata/format';

describe('formatValue', () => {
  it('prefers the description', () => {
    expect(formatValue({ value: [1, 250], description: '1/250' })).toBe('1/250');
  });

  it('falls back to the raw value when there is no description', () => {
    expect(formatValue({ value: ['TestCam'] })).toBe('TestCam');
    expect(formatValue({ value: 3 })).toBe('3');
  });

  it('formats rationals as fractions', () => {
    expect(formatValue({ value: [[52, 1], [31, 1], [0, 1]] })).toBe('52/1, 31/1, 0/1');
  });

  it('shows binary values as "binary data, N bytes"', () => {
    expect(formatValue({ value: new Uint8Array(120), description: '[raw]' })).toBe(
      'binary data, 120 bytes',
    );
    expect(formatValue(new ArrayBuffer(10))).toBe('binary data, 10 bytes');
    expect(formatValue({ value: new Array(40).fill(7) })).toBe('binary data, 40 bytes');
  });

  it('does not treat short number lists as binary', () => {
    expect(formatValue({ value: [0, 2, 3, 2] })).toBe('0, 2, 3, 2');
  });

  it('formats plain numbers from the gps group', () => {
    expect(formatValue(52.516666666666666)).toBe('52.516667');
    expect(formatValue(13)).toBe('13');
  });

  it('formats unknown objects as short JSON', () => {
    expect(formatValue({ a: 1 })).toBe('{"a":1}');
    expect(formatValue({ big: 'x'.repeat(400) }).endsWith('…')).toBe(true);
  });

  it('returns an empty string for missing values', () => {
    expect(formatValue(undefined)).toBe('');
    expect(formatValue({ value: null })).toBe('');
  });
});

describe('binaryText', () => {
  it('uses singular for one byte', () => {
    expect(binaryText(1)).toBe('binary data, 1 byte');
  });
});
