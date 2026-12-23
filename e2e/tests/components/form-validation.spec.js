import { test, expect } from '../../support/test.js';

// Behavior of form validation that must stay the same when the component library changes (D-054): messages
// appear at the field, mark it as invalid, describe it, and go away once the value is valid.

test.describe('Form validation', () => {
  test('required and invalid values are reported at their fields', async ({ page }) => {
    await page.goto('/login');
    const form = page.getByRole('main');
    const email = form.getByRole('textbox', { name: 'Email address' });
    const password = form.getByRole('textbox', { name: 'Password' });

    // The login form validates when it is submitted.
    const submit = form.getByRole('button', { name: 'Log in', exact: true });
    await submit.click();
    await expect(form.getByText('Please enter an email address')).toBeVisible();
    await expect(form.getByText('Please enter a password')).toBeVisible();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription('Please enter an email address');
    await expect(password).toHaveAttribute('aria-invalid', 'true');
    await expect(page).toHaveURL(/\/login/);

    await email.fill('not-an-email');
    await submit.click();
    await expect(form.getByText('The value you provided is not a valid email address')).toBeVisible();
    await expect(form.getByText('Please enter an email address')).toHaveCount(0);

    await email.fill('e2e-valid@example.com');
    await submit.click();
    await expect(form.getByText('The value you provided is not a valid email address')).toHaveCount(0);
    await expect(email).not.toHaveAttribute('aria-invalid', 'true');
    await expect(password).toHaveAttribute('aria-invalid', 'true');
  });
});
