import { startEnvironment } from './environment.js';

// Starts the test environment and keeps it running until Ctrl+C. Useful while writing tests:
//   yarn e2e:serve                         (terminal 1)
//   E2E_EXTERNAL_SERVER=1 yarn e2e <args>  (terminal 2)
// Tests that change data are not repeatable against the same environment; restart it to reset.
const stop = await startEnvironment({ log: message => console.log(`[e2e] ${message}`) });

const shutdown = async () => {
  console.log('[e2e] Stopping test environment');
  await stop();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
