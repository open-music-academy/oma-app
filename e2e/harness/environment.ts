import type { Log } from './targets.ts';
import { promises as fs } from 'node:fs';
import { getTarget } from './targets.ts';
import { isSamlIdpEnabled, startSamlIdp } from './saml-idp.ts';
import { seed } from '../fixture/seed.ts';
import { resetBucket, resetDatabase } from './reset.ts';
import { assertPortIsFree, startProcess, waitForUrl } from './processes.ts';
import { APP_PORT, APP_URL, CDN_PROXY_PORT, CDN_PROXY_URL, getAppEnv, getCdnProxyEnv, stateDir } from './config.ts';

// Brings up the complete test environment: production build of the target, empty database and bucket,
// CDN proxy and app, then the fixture data. Returns a function that stops the processes again.
export async function startEnvironment({ log = console.log }: { log?: Log } = {}) {
  const target = getTarget();
  await fs.mkdir(stateDir, { recursive: true });
  await Promise.all([assertPortIsFree(APP_PORT), assertPortIsFree(CDN_PROXY_PORT)]);

  await target.ensureBuild({ log });

  log('Resetting database and bucket');
  await Promise.all([resetDatabase(), resetBucket()]);

  // Before the app, which loads the identity provider's metadata when it starts
  const samlIdp = isSamlIdpEnabled() ? await startSamlIdp({ log }) : null;

  log(`Starting ${target.name} on ${APP_URL} and the CDN proxy on ${CDN_PROXY_URL}`);
  const cdnProxy = startProcess({ ...target.getCdnProxyProcess(), env: getCdnProxyEnv() });
  const app = startProcess({ ...target.getAppProcess(), env: { ...getAppEnv(), ...samlIdp?.appEnv } });

  const stop = async () => {
    await Promise.all([app.stop(), cdnProxy.stop(), samlIdp?.stop()]);
  };

  try {
    // The CDN proxy answers 403 for unknown paths, which means it is up.
    await waitForUrl(`${CDN_PROXY_URL}/`, { process: cdnProxy, isReady: res => res.status < 500 });
    await waitForUrl(`${APP_URL}/`, { process: app });

    log('Seeding fixture data');
    await seed({ log });
  } catch (error) {
    await stop();
    throw error;
  }

  log('Test environment is ready');
  return stop;
}
