import { expect } from '@playwright/test';
import { MAILDEV_URL } from '../harness/config.ts';

// The parts of Maildev's emails that the tests use
type Email = { to: { address: string }[]; subject: string; text: string; html: string };

async function fetchEmails(): Promise<Email[]> {
  const response = await fetch(`${MAILDEV_URL}/email`);
  if (!response.ok) {
    throw new Error(`Maildev returned HTTP ${response.status}`);
  }
  return response.json();
}

// Waits for the newest email to the given address whose subject matches, and returns it.
// Every test uses its own address, so tests running in parallel do not see each other's emails.
export async function waitForEmail({ to, subject = /.*/ }: { to: string; subject?: RegExp }): Promise<Email> {
  let found: Email | null = null;
  await expect
    .poll(
      async () => {
        const emails = await fetchEmails();
        found =
          emails
            .filter(email => email.to.some(recipient => recipient.address === to) && subject.test(email.subject))
            .at(-1) || null;
        return found;
      },
      { message: `Email to ${to} with subject ${subject}`, timeout: 15000 }
    )
    .not.toBeNull();
  return found!;
}

// Registration and password reset emails contain a code after "using the following code:".
export function extractVerificationCode(email: Email) {
  const match = email.text.match(/following code:\s+(\S+)/);
  if (!match) {
    throw new Error(`No verification code in email "${email.subject}"`);
  }
  return match[1];
}
