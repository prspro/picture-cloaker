import { describe, expect, it } from 'vitest';
import { cleanFileName } from '../../src/clean/clean-photo';

describe('cleanFileName', () => {
  it.each([
    ['IMG_0042.png', 'IMG_0042-clean.jpg'],
    ['IMG_0042.JPG', 'IMG_0042-clean.jpg'],
    ['photo', 'photo-clean.jpg'],
    ['my.holiday.jpeg', 'my.holiday-clean.jpg'],
    ['image.webp', 'image-clean.jpg'],
    ['.png', 'photo-clean.jpg'],
    ['', 'photo-clean.jpg'],
  ])('%s → %s', (input, expected) => {
    expect(cleanFileName(input)).toBe(expected);
  });
});
