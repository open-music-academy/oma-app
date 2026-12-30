import parseBool from 'parseboolean';

// The configuration values that differ between environments, read from the OMA_* environment variables;
// the fixed values are in app-config.ts

const getCsv = (str: string | undefined) =>
  (str || '')
    .split(',')
    .map(x => x.trim())
    .filter(x => !!x);

export function getEnvironmentConfig() {
  const trustProxy = /^\d+$/.test(process.env.OMA_TRUST_PROXY!)
    ? Number.parseInt(process.env.OMA_TRUST_PROXY!, 10)
    : parseBool(process.env.OMA_TRUST_PROXY || false.toString());

  return {
    appRootUrl: process.env.OMA_APP_ROOT_URL,
    port: Number(process.env.OMA_PORT) || 3000,
    trustProxy,
    mongoConnectionString: process.env.OMA_WEB_CONNECTION_STRING,
    skipMaintenance: parseBool(process.env.OMA_SKIP_MAINTENANCE || false.toString()),
    cdnEndpoint: process.env.OMA_CDN_ENDPOINT,
    cdnRegion: process.env.OMA_CDN_REGION,
    cdnAccessKey: process.env.OMA_CDN_ACCESS_KEY,
    cdnSecretKey: process.env.OMA_CDN_SECRET_KEY,
    cdnBucketName: process.env.OMA_CDN_BUCKET_NAME,
    cdnRootUrl: process.env.OMA_CDN_ROOT_URL,
    allowedLicenses: getCsv(process.env.OMA_ALLOWED_LICENSES),
    sessionSecret: process.env.OMA_SESSION_SECRET,
    sessionCookieDomain: process.env.OMA_SESSION_COOKIE_DOMAIN,
    sessionCookieName: process.env.OMA_SESSION_COOKIE_NAME,
    sessionCookieSecure: parseBool(process.env.OMA_SESSION_COOKIE_SECURE || false.toString()),
    sessionDurationInMinutes: Number(process.env.OMA_SESSION_DURATION_IN_MINUTES) || 60,
    consentCookieNamePrefix: process.env.OMA_CONSENT_COOKIE_NAME_PREFIX,
    uploadLiabilityCookieName: process.env.OMA_UPLOAD_LIABILITY_COOKIE_NAME,
    announcementCookieNamePrefix: process.env.OMA_ANNOUNCEMENT_COOKIE_NAME_PREFIX,
    xFrameOptions: process.env.OMA_X_FRAME_OPTIONS || null,
    xRoomsAuthSecret: process.env.OMA_X_ROOMS_AUTH_SECRET || null,
    mediaTrashExpiryTimeoutInDays: Number(process.env.OMA_MEDIA_TRASH_EXPIRY_TIMEOUT_IN_DAYS) || 365,
    searchRequestExpiryTimeoutInDays: Number(process.env.OMA_SEARCH_REQUEST_EXPIRY_TIMEOUT_IN_DAYS) || 365,
    documentRequestExpiryTimeoutInDays: Number(process.env.OMA_DOCUMENT_REQUEST_EXPIRY_TIMEOUT_IN_DAYS) || 365,
    smtpOptions: process.env.OMA_SMTP_OPTIONS,
    emailSenderAddress: process.env.OMA_EMAIL_SENDER_ADDRESS,
    adminEmailAddress: process.env.OMA_ADMIN_EMAIL_ADDRESS || null,
    initialUser: process.env.OMA_INITIAL_USER ? JSON.parse(process.env.OMA_INITIAL_USER) : null,
    basicAuthUsers: JSON.parse(process.env.OMA_BASIC_AUTH_USERS || '{}'),
    disabledPlugins: getCsv(process.env.OMA_DISABLED_PLUGINS),
    disabledFeatures: getCsv(process.env.OMA_DISABLED_FEATURES),
    disableScheduling: parseBool(process.env.OMA_DISABLE_SCHEDULING || false.toString()),
    exposeErrorDetails: parseBool(process.env.OMA_EXPOSE_ERROR_DETAILS || false.toString()),
    ambApiKey: process.env.OMA_AMB_API_KEY,
    samlAuthDecryption: process.env.OMA_SAML_AUTH_DECRYPTION ? JSON.parse(process.env.OMA_SAML_AUTH_DECRYPTION) : null,
    samlIdentityProviderKeys: getCsv(process.env.OMA_SAML_IDENTITY_PROVIDER_KEYS)
  };
}
