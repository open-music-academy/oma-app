import { startEnvironment } from './environment.js';

// With E2E_EXTERNAL_SERVER=1 the tests use an environment started separately with "yarn e2e:serve".
export default function globalSetup() {
  if (process.env.E2E_EXTERNAL_SERVER) {
    return null;
  }
  return startEnvironment({ log: message => console.log(`[e2e] ${message}`) });
}
