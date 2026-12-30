import type { Page } from '@playwright/test';
import { docUrl } from '../../support/urls.ts';
import { apiClientFor } from '../../support/actors.ts';
import { test, expect, getFixture } from '../../support/test.ts';
import { createPublicDocument } from '../../support/documents.ts';
import { pluginSections } from '../../fixture/plugins/contents.ts';

// Every page loads only its own code, and the server names all of it in the HTML (modulepreload), so that the
// browser does not find the files one after the other.
test.describe('Smoke: files of a page', () => {
  const loadedScripts = async (page: Page, url: string) => {
    await page.goto(url);
    return page.evaluate(() => ({
      loaded: performance
        .getEntriesByType('resource')
        .map(({ name }) => new URL(name).pathname)
        .filter(path => path.endsWith('.js')),
      preloaded: [...document.querySelectorAll('link[rel="modulepreload"]')].map(link => link.getAttribute('href'))
    }));
  };

  test('the login page loads exactly the files that are preloaded', async ({ page }) => {
    const { loaded, preloaded } = await loadedScripts(page, '/login');
    expect(preloaded.length).toBeGreaterThan(0);
    expect([...new Set(loaded)].sort()).toEqual([...preloaded].sort());
  });

  test('pages do not load the code of other pages', async ({ page }) => {
    const login = await loadedScripts(page, '/login');
    const search = await loadedScripts(page, '/search?query=e2e');
    expect(search.preloaded.filter(file => !login.preloaded.includes(file))).not.toEqual([]);
    expect(login.preloaded.filter(file => !search.preloaded.includes(file))).not.toEqual([]);
  });

  test('a document also preloads the plugins it uses', async ({ page }) => {
    const fixture = getFixture();
    const sections = pluginSections(fixture, 'musikisum/educandu-plugin-charts');
    const doc = await createPublicDocument(await apiClientFor(fixture.users.editor), { sections });
    const { loaded, preloaded } = await loadedScripts(page, docUrl(doc));
    expect(preloaded.some(file => file!.startsWith('/charts-display-'))).toBe(true);
    expect([...new Set(loaded)].sort()).toEqual([...preloaded].sort());
  });

  test('the homepage does not load the media player when it shows no video', async ({ page }) => {
    const { loaded } = await loadedScripts(page, '/');
    expect(loaded).not.toEqual([]);
    expect(loaded.filter(file => file.startsWith('/media-player-'))).toEqual([]);
  });
});
