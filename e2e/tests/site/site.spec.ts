import type { APIRequestContext } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { test, expect, getFixture, authStateOf } from '../../support/test.ts';
import { docUrl } from '../../support/urls.ts';
import { switchLanguage } from '../../support/language.ts';
import { AMB_API_KEY } from '../../harness/config.ts';
import { HOMEPAGE_DOCUMENT_KEYS } from '../../fixture/settings.ts';

// The parts of the site that oma-web adds on top of educandu: page and homepage templates, logos,
// mobile navigation, static files, OMA translations and the AMB configuration. They move into
// oma-app in Phase 2.

const fixture = getFixture();
const { documents, settings } = fixture;

const MOBILE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

async function expectAsset(request: APIRequestContext, assetUrl: string, contentType: string | RegExp) {
  const response = await request.get(assetUrl);
  expect(response.status(), assetUrl).toBe(200);
  expect(response.headers()['content-type'], assetUrl).toContain(contentType);
}

test.describe('Site: head and static files', () => {
  test('pages link the favicons and the web manifest', async ({ page, request }) => {
    await page.goto('/');
    const head = page.locator('head');
    await expect(head.locator('meta[name="application-name"]')).toHaveAttribute('content', 'Open Music Academy');

    const icons = [
      ['link[rel="icon"][sizes="32x32"]', 'image/png'],
      ['link[rel="icon"][sizes="16x16"]', 'image/png'],
      ['link[rel="apple-touch-icon"]', 'image/png'],
      ['link[rel="mask-icon"]', 'image/svg+xml'],
      ['link[rel="shortcut icon"]', 'image/vnd.microsoft.icon']
    ];
    for (const [selector, contentType] of icons) {
      const href = await head.locator(selector).getAttribute('href');
      await expectAsset(request, href!, contentType);
    }

    const manifestHref = await head.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await (await request.get(manifestHref!)).json();
    expect(manifest.name).toBe('Open Music Academy');
    for (const icon of manifest.icons) {
      await expectAsset(request, icon.src, 'image/png');
    }
  });

  test('pages use the Lato font', async ({ page }) => {
    await page.goto(docUrl(documents.harmony));
    const loadedFonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family);
    });
    expect(loadedFonts).toContain('Lato');
    await expect(page.locator('body')).toHaveCSS('font-family', /^Lato/);
  });

  test('response headers: no caching for pages, a year for build files, frame protection', async ({ request }) => {
    const pageResponse = await request.get('/');
    expect(pageResponse.headers()['cache-control']).toContain('no-store');
    expect(pageResponse.headers()['x-frame-options']).toBe('SAMEORIGIN');

    const html = await pageResponse.text();
    const buildFiles = [
      html.match(/src="(\/main-[A-Z0-9]{8}\.js)"/)![1],
      html.match(/href="(\/tailwind-[A-Z0-9]{8}\.css)"/)![1],
      html.match(/href="(\/translations-en-[A-Z0-9]{8}\.json)"/)![1]
    ];
    for (const url of buildFiles) {
      const response = await request.get(url);
      expect(response.status()).toBe(200);
      expect(response.headers()['cache-control'], url).toBe('public, max-age=31536000, immutable');
    }

    const faviconResponse = await request.get('/favicon.ico');
    expect(faviconResponse.status()).toBe(200);
    expect(faviconResponse.headers()['cache-control']).not.toContain('immutable');
  });
});

test.describe('Site: homepage', () => {
  test('shows logo, subtitle, document cards, presentations and trust logos', async ({ page, request }) => {
    await page.goto('/');

    await expect(page.locator('.HomepageTemplate-logo')).toContainText('Open Music Academy');
    await expect(page.getByText('Open educational music resources for everyone!')).toBeVisible();

    const cards = page.getByRole('region', { name: 'Recommended documents' });
    for (const key of HOMEPAGE_DOCUMENT_KEYS) {
      await expect(cards.getByText(documents[key].title)).toBeVisible();
    }

    await expect(page.getByText(/The Open Music Academy \(or OMA for short\) is the open platform/)).toBeVisible();
    await expect(page.getByText('Become part of the OER community!')).toBeVisible();

    for (const logo of settings.homepageTrustLogos) {
      await expect(page.locator(`a[href="${logo.institutionUrl}"]`)).toBeVisible();
    }

    const backgroundImages = await page.evaluate(() =>
      [...document.querySelectorAll('.HomepageTemplate *')]
        .flatMap(element => {
          const value = getComputedStyle(element).backgroundImage;
          return [...value.matchAll(/url\("([^"]+)"\)/g)].map(match => new URL(match[1]).pathname);
        })
        .filter(pathname => pathname.startsWith('/images/'))
    );
    expect(backgroundImages).toEqual(
      expect.arrayContaining([
        '/images/homepage-hero-left.svg',
        '/images/homepage-hero-right.svg',
        '/images/homepage-hero-transition.svg',
        '/images/homepage-documents-transition.svg'
      ])
    );
    for (const imageUrl of backgroundImages) {
      await expectAsset(request, imageUrl, 'image/svg+xml');
    }
  });

  test('the scroll indicator scrolls below the fold and the header becomes sticky', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.PageHeader-container.is-sticky')).toHaveCount(0);
    await page.getByRole('button', { name: 'Scroll down' }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
    await expect(page.locator('.PageHeader-container.is-sticky')).toHaveCount(1);
  });

  test('the German homepage uses the OMA texts', async ({ page }) => {
    await page.goto('/');
    await switchLanguage(page, 'EN', 'DE - Deutsch');
    await expect(page.getByText('Open Educational Resources zur Musik für alle!')).toBeVisible();
    await expect(page.getByText(/OMA umfasst derzeit \d+ Dokumente/)).toBeVisible();
  });
});

test.describe('Site: page header', () => {
  test('the header logo links to the homepage', async ({ page }) => {
    await page.goto(docUrl(documents.harmony));
    await page.locator('.PageHeader-logo a').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText('Open educational music resources for everyone!')).toBeVisible();
  });
});

test.describe('Site: mobile navigation for visitors', () => {
  test.use(MOBILE);

  test('the menu button opens the navigation drawer', async ({ page }) => {
    await page.goto(docUrl(documents.harmony));
    await expect(page.locator('.PageHeader-navigation--desktop')).toBeHidden();
    await page.locator('.PageHeader-navigation--mobile button').click();
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByText('Welcome to OMA!')).toBeVisible();
    await drawer.getByText('Log in', { exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe('Site: mobile navigation for users', () => {
  test.use({ ...MOBILE, storageState: authStateOf('user') });

  test('the drawer offers the user pages', async ({ page }) => {
    await page.goto('/');
    await page.locator('.PageHeader-navigation--mobile button').click();
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByText(fixture.users.user.displayName)).toBeVisible();
    for (const entry of ['Notifications', 'Profile', 'Settings', 'Recent contributions', 'Log out']) {
      await expect(drawer.getByText(entry, { exact: true })).toBeVisible();
    }
    await drawer.getByText('Dashboard', { exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });
});

test.describe('Site: AMB metadata endpoint', () => {
  test('lists public documents with the OMA publisher, image and subject', async ({ request }) => {
    const response = await request.get('/api/v1/amb/metadata', { headers: { 'x-api-key': AMB_API_KEY } });
    expect(response.status()).toBe(200);
    const items = await response.json();

    const harmony = items.find((item: { id: string }) => item.id.endsWith(`/docs/${documents.harmony._id}`));
    expect(harmony).toMatchObject({
      name: documents.harmony.title,
      publisher: [{ type: 'Organization', name: 'Open Music Academy' }],
      about: [{ id: 'https://w3id.org/kim/hochschulfaechersystematik/n78' }]
    });
    expect(harmony.image).toMatch(/\/images\/oma-amb-hero-logo\.png$/);
    await expectAsset(request, new URL(harmony.image).pathname, 'image/png');

    const ids = items.map((item: { id: string }) => item.id);
    expect(ids.some((id: string) => id.endsWith(`/docs/${documents.archived._id}`))).toBe(false);
    expect(ids.some((id: string) => id.endsWith(`/docs/${documents.roomLesson._id}`))).toBe(false);
  });

  test('requires the API key', async ({ request }) => {
    const response = await request.get('/api/v1/amb/metadata', { headers: { accept: 'application/json' } });
    expect(response.status()).toBe(403);
  });
});
