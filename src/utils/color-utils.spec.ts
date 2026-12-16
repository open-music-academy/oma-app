import { describe, expect, it } from 'vitest';
import { getContrastingTextColor } from './color-utils.ts';

describe('color-utils', () => {
  describe('getContrastingTextColor', () => {
    const testCases: [string, string][] = [
      ['#ffffff', '#000000'],
      ['#000000', '#ffffff'],
      ['#808080', '#000000'],
      ['#7f7f7f', '#ffffff'],
      ['#ffff00', '#000000'],
      ['#0000ff', '#ffffff'],
      ['#1890FF', '#ffffff']
    ];

    it.each(testCases)('for the background %s returns %s', (color, expectedResult) => {
      expect(getContrastingTextColor(color)).toBe(expectedResult);
    });
  });
});
