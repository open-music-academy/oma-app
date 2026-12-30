import type { UserKey } from '../fixture/users.ts';
import type { Fixture } from '../fixture/types.ts';
import type { BrowserContext, Page, Response } from '@playwright/test';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { APP_URL, CDN_PROXY_URL } from '../harness/config.ts';
import { authDir, fixtureFile } from '../fixture/seed.ts';
import { KNOWN_CONSOLE_ERRORS } from './known-errors.ts';

let cachedFixture: Fixture | null = null;

// IDs and credentials of the seeded data, written by the global setup.
export function getFixture() {
  cachedFixture ||= JSON.parse(readFileSync(fixtureFile, 'utf8')) as Fixture;
  return cachedFixture;
}

// Browser state of a logged-in fixture user, for test.use({ storageState: authStateOf('admin') }).
export function authStateOf(userKey: UserKey | 'initial-admin') {
  return path.resolve(authDir, `${userKey}.json`);
}

// The app renders pages on the server and hydrates them in the browser. Clicks before hydrateRoot()
// is called get lost; after that React replays them, so waiting for the root container is enough.
export async function waitForHydration(page: Page) {
  await page.waitForFunction(() => {
    const root = document.getElementById('root');
    return !!root && Object.keys(root).some(key => key.startsWith('__reactContainer$'));
  });
}

// Runs in every page and frame before the app's scripts. Until React has hydrated the page, the
// page ignores pointer events. Playwright treats such elements as not yet clickable and waits, so a
// click after a navigation the app starts itself (login redirect, popup) is not lost (issue I-002).
// Pages without the app root (iframes, files) are released at DOMContentLoaded.
function guardUntilHydrated() {
  const style = document.createElement('style');
  style.textContent = 'html { pointer-events: none !important; }';
  const isHydrated = () => {
    const root = document.getElementById('root');
    return !!root && Object.keys(root).some(key => key.startsWith('__reactContainer$'));
  };
  const attach = () => {
    if (!style.isConnected && document.documentElement) {
      document.documentElement.append(style);
    }
  };
  let timer: number | undefined;
  const release = () => {
    clearInterval(timer);
    style.remove();
  };
  attach();
  timer = window.setInterval(() => {
    attach();
    if (isHydrated()) {
      release();
    }
  }, 20);
  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('root')) {
      release();
    }
  });
}

// Page loads through goto() and reload() wait for hydration, so tests can interact right away.
function waitForHydrationOnLoad(page: Page) {
  const waitAfter =
    <Args extends unknown[]>(original: (...args: Args) => Promise<Response | null>) =>
    async (...args: Args) => {
      const response = await original(...args);
      await waitForHydration(page);
      return response;
    };
  page.goto = waitAfter(page.goto.bind(page));
  page.reload = waitAfter(page.reload.bind(page));
  return page;
}

// A page in another browser context (a second user, an anonymous visitor) that waits for hydration
// like the test's own page. Use it instead of context.newPage().
export async function newPageIn(context: BrowserContext) {
  await context.addInitScript(guardUntilHydrated);
  return waitForHydrationOnLoad(await context.newPage());
}

const isOwnOrigin = (requestUrl: string) => requestUrl.startsWith(APP_URL) || requestUrl.startsWith(CDN_PROXY_URL);

export const test = base.extend<{ allowedErrors: (string | RegExp)[] }>({
  // Messages that a single test expects (for example a deliberate 403), as strings or regular expressions.
  allowedErrors: [[], { option: true }],

  context: async ({ context }, use) => {
    await context.addInitScript(guardUntilHydrated);
    await use(context);
  },

  page: async ({ page, allowedErrors }, use, testInfo) => {
    const problems: string[] = [];
    const allowList = [...KNOWN_CONSOLE_ERRORS, ...allowedErrors];
    const isAllowed = (message: string) =>
      allowList.some(entry => (typeof entry === 'string' ? message.includes(entry) : entry.test(message)));

    page.on('pageerror', error => {
      const message = `Uncaught error: ${error.message}`;
      if (!isAllowed(message)) {
        problems.push(message);
      }
    });

    page.on('console', msg => {
      if (msg.type() === 'error') {
        const message = `Console error: ${msg.text()} (${msg.location().url || 'unknown location'})`;
        if (!isAllowed(message)) {
          problems.push(message);
        }
      }
    });

    page.on('response', response => {
      if (response.status() >= 500 && isOwnOrigin(response.url())) {
        const message = `HTTP ${response.status()}: ${response.request().method()} ${response.url()}`;
        if (!isAllowed(message)) {
          problems.push(message);
        }
      }
    });

    waitForHydrationOnLoad(page);

    await use(page);

    if (problems.length) {
      await testInfo.attach('page-problems', { body: problems.join('\n'), contentType: 'text/plain' });
      expect(problems, 'The page reported errors (see the "page-problems" attachment)').toEqual([]);
    }
  }
});

export { expect };
