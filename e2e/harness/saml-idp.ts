import type { Log } from './targets.ts';
import path from 'node:path';
import selfsigned from 'selfsigned';
import { promises as fs } from 'node:fs';
import { getTarget } from './targets.ts';
import { waitForUrl } from './processes.ts';
import { DockerContainer } from '../../dev-tools/docker-container.ts';
import { APP_URL, e2eDir, SAML_IDP_KEY, SAML_IDP_PORT, SAML_IDP_URL, stateDir } from './config.ts';

const IMAGE = 'cirrusid/simplesamlphp:v2.5.3.1.20261023T014150';
const CONTAINER_NAME = 'e2e-saml-idp';
const INSTALL_DIR = '/var/simplesamlphp';

const configDir = path.resolve(e2eDir, 'saml-idp');
const keysDir = path.resolve(stateDir, 'saml-idp');

// Not for the screenshot and style comparisons: with an identity provider, the login page shows one more button than in
// the baseline. oma-web does not know the local identity provider.
export function isSamlIdpEnabled() {
  return !process.env.E2E_GALLERY && !process.env.E2E_STYLES && getTarget().name !== 'oma-web';
}

function createCertificate(name: string) {
  return selfsigned.generate([{ name: 'commonName', value: name }], { keySize: 2048 });
}

// Starts SimpleSAMLphp in Docker as the identity provider for the SAML login (configuration in e2e/saml-idp/).
// The keys are created on every start. Returns the environment variables that the app needs for it.
export async function startSamlIdp({ log }: { log: Log }) {
  log(`Starting the SAML identity provider on ${SAML_IDP_URL}`);

  const [idp, sp] = await Promise.all([createCertificate('e2e-idp'), createCertificate('e2e-sp')]);
  await fs.mkdir(keysDir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.resolve(keysDir, 'idp.key'), idp.private),
    fs.writeFile(path.resolve(keysDir, 'idp.crt'), idp.cert),
    fs.writeFile(path.resolve(keysDir, 'sp.crt'), sp.cert)
  ]);

  const container = new DockerContainer({
    name: CONTAINER_NAME,
    image: IMAGE,
    portMappings: [`127.0.0.1:${SAML_IDP_PORT}:80`],
    env: {
      SSP_ENABLE_IDP: 'true',
      SSP_ENABLED_MODULES: 'exampleauth',
      SSP_SECRET_SALT: 'e2e',
      SSP_BASE_URL_PATH: `${SAML_IDP_URL}/simplesaml/`,
      IDP_ENTITY_ID: `${SAML_IDP_URL}/idp`,
      SP_ENTITY_ID: `${APP_URL}/saml-auth/id/${SAML_IDP_KEY}`,
      SP_ACS_URL: `${APP_URL}/saml-auth/login-callback/${SAML_IDP_KEY}`
    },
    volumes: [
      `${configDir}/config-override.php:${INSTALL_DIR}/config/config-override.php:ro`,
      `${configDir}/authsources.php:${INSTALL_DIR}/config/authsources.php:ro`,
      `${configDir}/saml20-idp-hosted.php:${INSTALL_DIR}/metadata/saml20-idp-hosted.php:ro`,
      `${configDir}/saml20-sp-remote.php:${INSTALL_DIR}/metadata/saml20-sp-remote.php:ro`,
      `${configDir}/apache.conf:/etc/apache2/sites-enabled/000-default.conf:ro`,
      `${keysDir}/idp.key:${INSTALL_DIR}/cert/idp.key:ro`,
      `${keysDir}/idp.crt:${INSTALL_DIR}/cert/idp.crt:ro`,
      `${keysDir}/sp.crt:${INSTALL_DIR}/cert/sp.crt:ro`
    ],
    startupGracePeriod: 0
  });

  await container.ensureIsRemoved();
  await container.run();
  await waitForUrl(`${SAML_IDP_URL}/simplesaml/module.php/saml/idp/metadata`);

  return {
    appEnv: {
      OMA_SAML_AUTH_DECRYPTION: JSON.stringify({ pvk: sp.private, cert: sp.cert }),
      OMA_SAML_IDENTITY_PROVIDER_KEYS: SAML_IDP_KEY
    },
    stop: () => container.ensureIsRemoved()
  };
}
