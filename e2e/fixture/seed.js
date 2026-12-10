import path from 'node:path';
import { promises as fs } from 'node:fs';
import { ApiClient } from '../harness/api-client.js';
import { INITIAL_ADMIN, stateDir } from '../harness/config.js';

export const authDir = path.resolve(stateDir, 'auth');
export const fixtureFile = path.resolve(stateDir, 'fixture.json');

// Creates all fixture data through the app's API (and the database where the API has no way in),
// stores a logged-in browser state per fixture user and writes the IDs tests need to fixture.json.
export async function seed({ log }) {
  await fs.mkdir(authDir, { recursive: true });

  const admin = new ApiClient();
  const adminUser = await admin.login(INITIAL_ADMIN);
  await admin.saveStorageState(path.resolve(authDir, 'initial-admin.json'));

  const fixture = {
    users: {
      initialAdmin: { _id: adminUser._id, ...INITIAL_ADMIN }
    }
  };

  await fs.writeFile(fixtureFile, JSON.stringify(fixture, null, 2));
  log(`Fixture written to ${fixtureFile}`);
  return fixture;
}
