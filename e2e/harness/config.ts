import dns from 'node:dns';
import path from 'node:path';
import url from 'node:url';

// The app binds sessions to the client IP (first characters of the session ID are a hash of req.ip).
// All clients must therefore reach the app over the same IP: Node (seeding, API helpers) and
// Chromium both use IPv4 for "localhost" (see also the --host-resolver-rules in playwright.config.ts).
dns.setDefaultResultOrder('ipv4first');

const thisDir = path.dirname(url.fileURLToPath(import.meta.url));

export const e2eDir = path.resolve(thisDir, '..');
export const repoDir = path.resolve(e2eDir, '..');
export const workspaceDir = path.resolve(repoDir, '..');
export const stateDir = path.resolve(e2eDir, '.state');

// Server and browser must use the same timezone. The app renders dates on the server and again in
// the browser; with different timezones (a CI runner in UTC, the browser in Berlin) the texts differ
// and React reports hydration errors.
export const TIMEZONE = 'Europe/Berlin';

export const APP_PORT = 3100;
export const CDN_PROXY_PORT = 10100;
export const APP_URL = `http://localhost:${APP_PORT}`;
export const CDN_PROXY_URL = `http://localhost:${CDN_PROXY_PORT}`;

export const MONGO_ADMIN_URL = 'mongodb://root:rootpw@localhost:27017/?replicaSet=educandurs&authSource=admin';
export const DB_NAME = 'e2e-educandu-db';
export const DB_URL = `mongodb://root:rootpw@localhost:27017/${DB_NAME}?replicaSet=educandurs&authSource=admin`;

export const S3 = {
  endpoint: 'http://localhost:9000',
  region: 'eu-central-1',
  accessKey: 'UVDXF41PYEAX0PXD8826',
  secretKey: 'SXtajmM3uahrQ1ALECh3Z3iKT76s2s5GBJlbQMZx',
  bucketName: 'e2e-educandu-cdn'
};
export const S3_BUCKET_URL = `${S3.endpoint}/${S3.bucketName}`;

export const MAILDEV_URL = 'http://localhost:8000';
export const SMTP_URL = 'smtp://127.0.0.1:8025/?ignoreTLS=true';

// The SAML identity provider (saml-idp.ts). 127.0.0.1 and not localhost: to the browser, it is then another
// site than the app, like the identity providers of the universities.
export const SAML_IDP_PORT = 8100;
export const SAML_IDP_URL = `http://127.0.0.1:${SAML_IDP_PORT}`;
export const SAML_IDP_KEY = 'localtest';

export const AMB_API_KEY = 'E2EAMB0000000000000000000000000A';
export const SESSION_COOKIE_NAME = 'SESSION_ID_OMA_E2E';
export const CONSENT_COOKIE_NAME_PREFIX = 'CONSENT_OMA_E2E';
export const UPLOAD_LIABILITY_COOKIE_NAME = 'UPLOAD_LIABILITY_OMA_E2E';
export const ANNOUNCEMENT_COOKIE_NAME_PREFIX = 'ANNOUNCEMENT_OMA_E2E';
export const X_ROOMS_AUTH_SECRET = 'E2E5C7A1B9D34F0E8A6B2C4D6E8F0A12';

export const INITIAL_ADMIN = {
  displayName: 'E2E Initial Admin',
  email: 'initial-admin@e2e.test',
  password: 'e2e-initial-admin-password'
};

// Environment of the application under test. Mirrors the development setup of oma-web (now dev-tools/tasks.ts),
// but with its own database, bucket, ports and cookie names, so tests never touch local development data.
export function getAppEnv() {
  return {
    NODE_ENV: 'production',
    TZ: TIMEZONE,
    OMA_PORT: String(APP_PORT),
    OMA_APP_ROOT_URL: APP_URL,
    OMA_WEB_CONNECTION_STRING: DB_URL,
    OMA_CDN_ENDPOINT: S3.endpoint,
    OMA_CDN_REGION: S3.region,
    OMA_CDN_ACCESS_KEY: S3.accessKey,
    OMA_CDN_SECRET_KEY: S3.secretKey,
    OMA_CDN_BUCKET_NAME: S3.bucketName,
    OMA_CDN_ROOT_URL: CDN_PROXY_URL,
    OMA_ALLOWED_LICENSES:
      'CC0-1.0,CC-BY-4.0,CC-BY-SA-4.0,CC-BY-NC-4.0,CC-BY-NC-SA-4.0,CC-BY-ND-4.0,CC-BY-NC-ND-4.0,MIT',
    OMA_SESSION_SECRET: 'e2e5a8b1c3d74e9f8a0b1c2d3e4f5a6b',
    OMA_SESSION_COOKIE_DOMAIN: 'localhost',
    OMA_SESSION_COOKIE_NAME: SESSION_COOKIE_NAME,
    OMA_SESSION_COOKIE_SECURE: 'false',
    OMA_CONSENT_COOKIE_NAME_PREFIX: CONSENT_COOKIE_NAME_PREFIX,
    OMA_UPLOAD_LIABILITY_COOKIE_NAME: UPLOAD_LIABILITY_COOKIE_NAME,
    OMA_ANNOUNCEMENT_COOKIE_NAME_PREFIX: ANNOUNCEMENT_COOKIE_NAME_PREFIX,
    OMA_X_ROOMS_AUTH_SECRET: X_ROOMS_AUTH_SECRET,
    OMA_EMAIL_SENDER_ADDRESS: 'oma-e2e@e2e.test',
    OMA_SMTP_OPTIONS: SMTP_URL,
    OMA_INITIAL_USER: JSON.stringify(INITIAL_ADMIN),
    OMA_EXPOSE_ERROR_DETAILS: 'true',
    OMA_SKIP_MAINTENANCE: 'false',
    OMA_AMB_API_KEY: AMB_API_KEY,
    OMA_SAML_AUTH_DECRYPTION: '',
    OMA_SAML_IDENTITY_PROVIDER_KEYS: '',
    OMA_TRUST_PROXY: 'true',
    OMA_X_FRAME_OPTIONS: 'SAMEORIGIN',
    // The jobs handle one event (or batch task) per interval, the oldest first. With the normal second between two
    // events, the notification tests wait for the events of all tests before them.
    BUSY_POLL_INTERVAL_IN_MS: '50',
    IDLE_POLL_INTERVAL_IN_MS: '1000'
  };
}

// Environment of the rooms-auth-lambda dev server, which plays the role of CloudFront + Lambda@Edge.
export function getCdnProxyEnv() {
  return {
    NODE_ENV: 'production',
    PORT: String(CDN_PROXY_PORT),
    WEBSITE_BASE_URL: APP_URL,
    CDN_BASE_URL: S3_BUCKET_URL,
    SESSION_COOKIE_NAME,
    X_ROOMS_AUTH_SECRET
  };
}
