import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { withDatabase } from '../harness/reset.js';
import { ApiClient } from '../harness/api-client.js';
import { buildUserRecord } from '../fixture/seed.js';

// Short random string for names, emails and titles that must not collide between tests.
export function uniqueSuffix() {
  return randomBytes(5).toString('hex');
}

// Creates a verified, active account directly in the database. Tests that change a user
// (password, profile, role, memberships) use such a user instead of a shared fixture user.
export async function createUser({ role = 'user', displayName = null, storagePlanId = null } = {}) {
  const suffix = uniqueSuffix();
  const user = {
    _id: `e2etmp${suffix}`,
    email: `tmp-${suffix}@e2e.test`,
    password: `e2e-password-${suffix}`,
    displayName: displayName || `E2E Temp ${suffix}`,
    role
  };
  const record = buildUserRecord(user, await bcrypt.hash(user.password, 4));
  record.storage.planId = storagePlanId;
  await withDatabase(db => db.collection('users').insertOne(record));
  return user;
}

export function findUserRecord(userId) {
  return withDatabase(db => db.collection('users').findOne({ _id: userId }));
}

// API client logged in as the given user, for arranging data without the UI.
export async function apiClientFor(user) {
  const client = new ApiClient();
  await client.login(user);
  return client;
}

// Logs the browser context of the page in as the given user (without the login form).
export async function signIn(page, user) {
  const client = await apiClientFor(user);
  await page.context().addCookies(client.getStorageState().cookies);
  return client;
}
