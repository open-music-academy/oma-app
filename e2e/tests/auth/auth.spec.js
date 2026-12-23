import { test, expect, authStateOf, newPageIn } from '../../support/test.js';
import { chooseOption } from '../../support/components.js';
import { waitForEmail, extractVerificationCode } from '../../support/mail.js';
import { apiClientFor, createUser, findUserRecord, signIn, uniqueSuffix } from '../../support/actors.js';
import { adminUrl, dashboardUrl, loginRedirectPattern, userProfileUrl } from '../../support/urls.js';
import { clickMenuItem } from '../../support/menu.js';

async function fillLoginForm(page, { email, password }) {
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
}

const header = page => page.getByRole('banner');

test.describe('Login and logout', () => {
  test('a user logs in with the form and logs out from the user menu', async ({ page }) => {
    const user = await createUser();

    await page.goto('/login');
    await fillLoginForm(page, user);
    await expect(header(page).getByText(user.displayName)).toBeVisible();

    await clickMenuItem(header(page).getByText(user.displayName), page.getByRole('menuitem', { name: 'Log out' }));
    await expect(page.getByText('Log in', { exact: true }).first()).toBeVisible();

    await page.goto(dashboardUrl());
    await expect(page).toHaveURL(loginRedirectPattern('/dashboard'));
  });

  test('the login form returns to the requested page', async ({ page }) => {
    const user = await createUser();

    await page.goto(dashboardUrl());
    await expect(page).toHaveURL(loginRedirectPattern('/dashboard'));
    await fillLoginForm(page, user);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText('Your role: User')).toBeVisible();
  });

  test('wrong credentials are rejected', async ({ page }) => {
    const user = await createUser();

    await page.goto('/login');
    await fillLoginForm(page, { email: user.email, password: 'not-the-password' });
    await expect(page.getByText('The credentials you have entered are not correct.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe('Registration', () => {
  test('a visitor registers, confirms the email code and lands on the dashboard', async ({ page }) => {
    const suffix = uniqueSuffix();
    const email = `register-${suffix}@e2e.test`;
    const displayName = `E2E New ${suffix}`;
    const password = `e2e-register-${suffix}`;

    await page.goto('/register');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByLabel('Display name').fill(displayName);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Create account' }).click();

    const verificationEmail = await waitForEmail({ to: email, subject: /Welcome to/ });
    expect(verificationEmail.text).toContain(displayName);

    await page.getByLabel('Verification code').fill(extractVerificationCode(verificationEmail));
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.getByRole('button', { name: 'Show my dashboard' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(displayName).first()).toBeVisible();
    await expect(page.getByText('Your role: User')).toBeVisible();
  });

  test.describe(() => {
    // The app answers a wrong code with HTTP 404, which the browser logs.
    test.use({ allowedErrors: ['404 (Not Found) (http://localhost:3100/api/v1/users/complete-registration)'] });

    test('a wrong verification code is rejected', async ({ page }) => {
      const suffix = uniqueSuffix();
      const email = `register-${suffix}@e2e.test`;

      await page.goto('/register');
      await page.getByLabel('Email address').fill(email);
      await page.getByLabel('Password').fill(`e2e-register-${suffix}`);
      await page.getByLabel('Display name').fill(`E2E New ${suffix}`);
      await page.getByRole('checkbox').check();
      await page.getByRole('button', { name: 'Create account' }).click();
      await waitForEmail({ to: email, subject: /Welcome to/ });

      await page.getByLabel('Verification code').fill('wrongcode');
      await page.getByRole('button', { name: 'Confirm' }).click();
      await expect(page.getByText('The verification code is invalid or expired')).toBeVisible();
    });
  });

  test('an email address that is already in use is rejected', async ({ page }) => {
    const user = await createUser();

    await page.goto('/register');
    await page.getByLabel('Email address').fill(user.email);
    await page.getByLabel('Password').fill('e2e-some-password');
    await page.getByLabel('Display name').fill('E2E Duplicate');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('The email address is already registered')).toBeVisible();
  });
});

test.describe('Password reset', () => {
  test('a user resets the password with the emailed code and logs in with the new one', async ({ page }) => {
    const user = await createUser();
    const newPassword = `e2e-new-password-${uniqueSuffix()}`;

    await page.goto('/login');
    await page.getByRole('link', { name: 'Forgot your password?' }).click();
    await expect(page).toHaveURL(/\/reset-password/);
    await page.getByLabel('Email address').fill(user.email);
    await page.getByLabel('New password').fill(newPassword);
    await page.getByRole('button', { name: 'Change password' }).click();

    const resetEmail = await waitForEmail({ to: user.email, subject: /.*/ });
    await page.getByLabel('Verification code').fill(extractVerificationCode(resetEmail));
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByText('Password changed successfully!')).toBeVisible();

    await expect(apiClientFor(user)).rejects.toThrow();
    await expect(apiClientFor({ ...user, password: newPassword })).resolves.toBeTruthy();
  });
});

test.describe('Profile', () => {
  test('a user edits the public profile and sees it on the profile page', async ({ page }) => {
    const user = await createUser();
    const newDisplayName = `E2E Renamed ${uniqueSuffix()}`;
    await signIn(page, user);

    await page.goto(dashboardUrl('settings'));
    await page.getByLabel('Display name').fill(newDisplayName);
    await page.getByLabel('Organization').fill('E2E Conservatory');
    await page.getByRole('button', { name: 'Save' }).first().click();
    await expect(page.getByText('Your account was updated successfully.')).toBeVisible();
    await expect(header(page).getByText(newDisplayName)).toBeVisible();

    await page.goto(userProfileUrl(user));
    await expect(page.getByText(newDisplayName).first()).toBeVisible();
    await expect(page.getByText('E2E Conservatory')).toBeVisible();
  });

  test('a user changes the notification settings', async ({ page }) => {
    const user = await createUser();
    await signIn(page, user);

    await page.goto(dashboardUrl('settings'));
    await page.getByText('weekly', { exact: true }).click();
    await page.getByRole('button', { name: 'Save' }).last().click();
    await expect(page.getByText('Your account was updated successfully.')).toBeVisible();
    await expect.poll(async () => (await findUserRecord(user._id)).emailNotificationFrequency).toBe('weekly');
  });
});

test.describe('User administration', () => {
  test.use({ storageState: authStateOf('admin') });

  test('an administrator changes the role of a user', async ({ page, browser }) => {
    const user = await createUser();

    await page.goto(adminUrl('user-accounts'));
    await page.getByPlaceholder(/filter/i).fill(user.email);
    const row = page.getByRole('row').filter({ hasText: user.email });
    await expect(row).toBeVisible();
    await chooseOption(page, row.getByRole('combobox').first(), /^Editor$/);
    await expect.poll(async () => (await findUserRecord(user._id)).role).toBe('editor');

    const userContext = await browser.newContext();
    const userPage = await newPageIn(userContext);
    await signIn(userPage, user);
    await userPage.goto(dashboardUrl());
    await expect(userPage.getByText('Your role: Editor')).toBeVisible();
    await userContext.close();
  });

  test('an administrator assigns a role to the selected users', async ({ page }) => {
    const user = await createUser();

    await page.goto(adminUrl('user-accounts'));
    await page.getByPlaceholder(/filter/i).fill(user.email);
    const row = page.getByRole('row').filter({ hasText: user.email });
    await row.getByRole('checkbox').check();
    await page.getByText('Execute action for all').click();
    const dialog = page.getByRole('dialog', { name: 'Execute action for multiple user accounts' });

    // The roles are a segmented control (Segmented, shadcn/ui's tab strip since the Phase 5a fixes): a click chooses
    // one, and the arrow keys move the choice
    const roles = dialog.getByRole('tablist', { name: 'segmented control' });
    await expect(roles.getByRole('tab', { name: 'User', exact: true })).toHaveAttribute('aria-selected', 'true');
    await roles.getByRole('tab', { name: 'Maintainer', exact: true }).click();
    await expect(roles.getByRole('tab', { name: 'Maintainer', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(roles.getByRole('tab', { name: 'Editor', exact: true })).toHaveAttribute('aria-selected', 'true');

    await dialog.getByRole('button', { name: 'Execute action for all' }).click();
    await expect.poll(async () => (await findUserRecord(user._id)).role).toBe('editor');
  });
});
