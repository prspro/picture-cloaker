import { describe, expect, it } from 'vitest';
import { readMetadata } from '../../src/metadata/read';
import {
  buildJpeg,
  buildPng,
  buildWebp,
  sampleTiff,
  toArrayBuffer,
} from '../helpers/build-files';

function values(report: Awaited<ReturnType<typeof readMetadata>>) {
  return Object.fromEntries(
    report.sections.flatMap((s) => s.items.map((i) => [`${s.id}/${i.label}`, i.value])),
  );
}

describe('readMetadata', () => {
  for (const [format, build] of [
    ['JPEG', () => buildJpeg(sampleTiff())],
    ['PNG', () => buildPng(sampleTiff())],
    ['WebP', () => buildWebp(sampleTiff())],
  ] as const) {
    it(`reads camera, date and location from a ${format}`, async () => {
      const report = await readMetadata(toArrayBuffer(build()));
      const v = values(report);

      expect(report.isEmpty).toBe(false);
      expect(report.problems).toEqual([]);
      expect(v['camera/Camera make']).toBe('TestCam');
      expect(v['camera/Camera model']).toBe('X100');
      expect(v['dateTime/Date taken']).toBe('2024:05:06 07:08:09');
      expect(report.sections.find((s) => s.id === 'location')?.sensitive).toBe(true);
      expect(Number(v['location/Latitude (decimal degrees)'])).toBeCloseTo(52.516667, 5);
      expect(Number(v['location/Longitude (decimal degrees)'])).toBeCloseTo(13.4, 5);
    });
  }

  it('reports a JPEG without metadata as empty, without problems', async () => {
    const report = await readMetadata(toArrayBuffer(buildJpeg(null)));
    expect(report.isEmpty).toBe(true);
    expect(report.problems).toEqual([]);
    expect(report.sections.every((s) => s.id === 'file')).toBe(true);
  });

  it('never rejects on garbage input', async () => {
    const report = await readMetadata(toArrayBuffer(new TextEncoder().encode('not an image')));
    expect(report.isEmpty).toBe(true);
  });
});
