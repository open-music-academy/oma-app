import { startEnvironment } from './environment.js';
import { withDatabase } from './reset.js';

// With E2E_EXTERNAL_SERVER=1 (gulp --external) the tests use an environment started separately with "gulp e2eServe".
// Repeated runs against it would hit the rate limits (per IP) of password resets, so all counters are cleared.
export default async function globalSetup() {
  if (process.env.E2E_EXTERNAL_SERVER) {
    await withDatabase(db => db.collection('requestLimitRecords').deleteMany({}));
    return null;
  }
  return startEnvironment({ log: message => console.log(`[e2e] ${message}`) });
}
