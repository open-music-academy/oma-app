import { describe, expect, it } from 'vitest';
import { getFilesToPreload } from './page-files.ts';

const pageFiles = {
  pages: { login: ['main.js', 'login.js'], document: ['main.js', 'document.js', 'shared.js'] },
  pluginDisplays: { markdown: ['markdown.js', 'shared.js'], charts: ['charts.js'], piano: ['piano.js'] }
};

describe('page-files', () => {
  it('returns the files of the page', () => {
    expect(getFilesToPreload('login', {}, pageFiles)).toEqual(['main.js', 'login.js']);
  });

  it('adds the displays of the plugins in the document, every file once', () => {
    const sections = [{ type: 'markdown' }, { type: 'musikisum/educandu-plugin-charts' }, { type: 'markdown' }];
    expect(getFilesToPreload('document', { doc: { sections }, templateSections: [] }, pageFiles)).toEqual([
      'main.js',
      'document.js',
      'shared.js',
      'markdown.js',
      'charts.js'
    ]);
  });

  it.each([
    ['revision', { revision: { sections: [{ type: 'markdown' }] } }],
    ['document input', { documentRevision: { sections: [{ type: 'markdown' }] } }],
    ['comparison', { revisions: [{ sections: [] }, { sections: [{ type: 'markdown' }] }] }]
  ])('finds the sections of a %s', (_name, initialState) => {
    expect(getFilesToPreload('document', initialState, pageFiles)).toContain('markdown.js');
  });

  it('ignores unknown pages and plugins', () => {
    expect(getFilesToPreload('unknown', { doc: { sections: [{ type: 'unknown' }] } }, pageFiles)).toEqual([]);
  });
});
