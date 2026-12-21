import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { parseDesignValues, toLessGlobalVars } from './design-values.ts';

describe('design-values', () => {
  describe('parseDesignValues', () => {
    it('reads the --oma-* properties and nothing else', () => {
      const css =
        ":root {\n  --oma-primary: #6D8BB1;\n  --oma-font-family: 'Lato', sans-serif;\n  --primary: red;\n}\n";
      expect(parseDesignValues(css)).toEqual({ 'primary': '#6D8BB1', 'font-family': "'Lato', sans-serif" });
    });

    it('rejects a value that is defined twice', () => {
      expect(() => parseDesignValues(':root {\n  --oma-radius: 8px;\n  --oma-radius: 4px;\n}\n')).toThrow(
        '--oma-radius is defined more than once'
      );
    });

    it('finds the values the LESS variables need in theme.css', () => {
      const values = parseDesignValues(readFileSync(path.resolve('src/styles/theme.css'), 'utf8'));
      expect(values).toMatchObject({ 'primary': '#6D8BB1', 'radius': '8px', 'control-height': '32px' });
    });
  });

  describe('toLessGlobalVars', () => {
    it('prefixes the names', () => {
      expect(toLessGlobalVars({ primary: '#6D8BB1' })).toEqual({ 'oma-primary': '#6D8BB1' });
    });
  });
});
