import { describe, expect, it } from 'vitest';
import { getRouteWildcardValue } from './route-utils.ts';

const testCases = [
  { segments: undefined, expectedResult: '' },
  { segments: [''], expectedResult: '' },
  { segments: ['slug'], expectedResult: 'slug' },
  { segments: ['a', 'b'], expectedResult: 'a/b' },
  { segments: ['slug', ''], expectedResult: 'slug' },
  { segments: ['a', 'b', ''], expectedResult: 'a/b' },
  { segments: ['', '', 'slug'], expectedResult: 'slug' },
  { segments: ['a/b', 'c'], expectedResult: 'a/b/c' }
];

describe('route-utils', () => {
  describe('getRouteWildcardValue', () => {
    testCases.forEach(({ segments, expectedResult }) => {
      it(`returns '${expectedResult}' for ${JSON.stringify(segments)}`, () => {
        expect(getRouteWildcardValue(segments)).toBe(expectedResult);
      });
    });
  });
});
