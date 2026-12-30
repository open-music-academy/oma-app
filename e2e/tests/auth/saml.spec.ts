import type { Page, Route, TestInfo } from '@playwright/test';
import type { TestUser } from '../../fixture/types.ts';
import { test, expect } from '../../support/test.ts';
import { SAML_IDP_KEY, SAML_IDP_URL } from '../../harness/config.ts';
import { createUser } from '../../support/actors.ts';
import { clickMenuItem } from '../../support/menu.ts';
import { dashboardUrl } from '../../support/urls.ts';

// The header of the home page has no banner role, so the name is looked up in the whole page
const userMenu = (page: Page, user: TestUser) => page.getByText(user.displayName).first();
const callbackUrl = `**/saml-auth/login-callback/${SAML_IDP_KEY}`;

// Users of the identity provider (e2e/saml-idp/authsources.php). The app remembers which OMA account they are
// connected to, so every test has its own, and another one when CI runs it again.
function idpUser(number: number, testInfo: TestInfo) {
  const username = `student${number + testInfo.retry * 20}`;
  return { username, password: `${username}-password` };
}

// With a single identity provider, the app skips the dialog for choosing the institution
async function startShibbolethLogin(page: Page) {
  await page.getByRole('button', { name: 'Log in with Shibboleth' }).click();
}

async function logInAtIdentityProvider(page: Page, { username, password }: ReturnType<typeof idpUser>) {
  await expect(page).toHaveURL(url => url.href.startsWith(SAML_IDP_URL));
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"], input[type="submit"]').last().click();
}

async function connectToAccount(page: Page, user: TestUser) {
  await page.getByRole('button', { name: 'Connect to an existing account' }).click();
  await page.getByLabel('Email address').fill(user.email);
  await page.getByRole('textbox', { name: 'Password' }).fill(user.password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
}

// Changes the identity provider's response on its way through the browser, like an attacker would
async function changeSamlResponse(page: Page, change: (xml: string) => string) {
  let isChanged = false;
  await page.route(callbackUrl, async (route: Route) => {
    const form = new URLSearchParams(route.request().postData()!);
    const original = Buffer.from(form.get('SAMLResponse')!, 'base64').toString('utf8');
    const changed = change(original);
    isChanged = changed !== original;
    form.set('SAMLResponse', Buffer.from(changed, 'utf8').toString('base64'));
    await route.continue({ postData: form.toString() });
  });
  return { isChanged: () => isChanged };
}

test.describe('SAML login', () => {
  test('a student connects the university login to an OMA account once and is then logged in directly', async ({
    page
  }, testInfo) => {
    const user = await createUser();
    const student = idpUser(1, testInfo);

    await page.goto('/login');
    await startShibbolethLogin(page);
    await logInAtIdentityProvider(page, student);
    await expect(page).toHaveURL(/\/connect-external-account/);
    await connectToAccount(page, user);
    await expect(userMenu(page, user)).toBeVisible();

    await clickMenuItem(userMenu(page, user), page.getByRole('menuitem', { name: 'Log out' }));
    await expect(page.getByText('Log in', { exact: true }).first()).toBeVisible();

    // The identity provider asks for the password again although it still has a session: the app demands it
    // (forceAuthn)
    await page.goto('/login');
    await startShibbolethLogin(page);
    await logInAtIdentityProvider(page, student);
    await expect(userMenu(page, user)).toBeVisible();
  });

  test('the SAML login returns to the requested page', async ({ page }, testInfo) => {
    const user = await createUser();

    await page.goto(dashboardUrl());
    await startShibbolethLogin(page);
    await logInAtIdentityProvider(page, idpUser(2, testInfo));
    await connectToAccount(page, user);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('Your role: User')).toBeVisible();
  });

  test('the service provider metadata names the callback address and the certificate', async ({ request }) => {
    const response = await request.get(`/saml-auth/metadata/${SAML_IDP_KEY}`);
    expect(response.status()).toBe(200);
    const xml = await response.text();
    expect(xml).toContain(`/saml-auth/id/${SAML_IDP_KEY}"`);
    expect(xml).toContain(`/saml-auth/login-callback/${SAML_IDP_KEY}"`);
    expect(xml).toContain('X509Certificate>');
  });
});

test.describe('Rejected SAML responses', () => {
  // The app answers a rejected response with its error page and status 500
  test.use({ allowedErrors: [/login-callback|status of 500/] });

  const manipulations = [
    {
      title: 'a response that was changed after it was signed',
      idpUserNumber: 3,
      change: (xml: string) => xml.replace(/(<samlp:Response[^>]*IssueInstant=")\d{4}/, '$12001')
    },
    {
      title: 'a response without its signature',
      idpUserNumber: 4,
      change: (xml: string) => xml.replace(/<ds:Signature[\s>][\s\S]*?<\/ds:Signature>/, '')
    }
  ];

  for (const { title, idpUserNumber, change } of manipulations) {
    test(`${title} does not log in`, async ({ page }, testInfo) => {
      const manipulation = await changeSamlResponse(page, change);
      await page.goto('/login');
      await startShibbolethLogin(page);
      const callbackResponse = page.waitForResponse(callbackUrl);
      await logInAtIdentityProvider(page, idpUser(idpUserNumber, testInfo));

      expect((await callbackResponse).status()).toBe(500);
      await page.waitForURL(callbackUrl);
      expect(manipulation.isChanged()).toBe(true);

      // Neither logged in nor known as a user of the identity provider: then the app would show the page for
      // connecting an account instead
      await page.goto(dashboardUrl());
      await expect(page).toHaveURL(/\/login\?redirect=/);
    });
  }
});
