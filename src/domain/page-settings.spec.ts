import { describe, expect, it } from 'vitest';
import { getPageSettings } from './page-settings.ts';

describe('getPageSettings', () => {
  it('replaces the help texts of the plugins by the languages they exist in', () => {
    const result = getPageSettings({
      license: { name: 'CC0' },
      pluginsHelpTexts: {
        'markdown': { en: 'Long text', de: 'Langer Text' },
        'image': { en: '', de: 'Nur deutsch' },
        'quick-tester': { en: '', de: '' }
      }
    });
    expect(result).toEqual({
      license: { name: 'CC0' },
      pluginsHelpLanguages: { markdown: ['en', 'de'], image: ['de'] }
    });
  });

  it('returns an empty list when there are no help texts', () => {
    expect(getPageSettings({})).toEqual({ pluginsHelpLanguages: {} });
  });
});
