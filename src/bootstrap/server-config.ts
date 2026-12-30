import * as z from 'zod';
import { APP_CONFIG } from './app-config.ts';
import uniqueId from '../utils/unique-id.ts';
import spdxLicenseList from 'spdx-license-list';
import { FEATURE_TOGGLES } from '../domain/constants.ts';
import { parse } from '../domain/validation.ts';
import { anyRequiredValueSchema } from '../domain/schemas/shared-schemas.ts';

const configSchema = z.strictObject({
  appName: z.string().min(1),
  appRootUrl: z.string().min(1),
  port: z.number().min(1).default(80),
  trustProxy: z.union([z.boolean(), z.int().min(0)]).default(false),
  mongoConnectionString: z.string().min(1),
  skipMaintenance: z.boolean().default(false),
  cdnEndpoint: z.string().min(1),
  cdnRegion: z.string().min(1),
  cdnAccessKey: z.string().min(1),
  cdnSecretKey: z.string().min(1),
  cdnBucketName: z.string().min(1),
  cdnRootUrl: z.string().min(1),
  sessionSecret: z.string().min(1).default(uniqueId.create()),
  sessionCookieDomain: z.string().min(1).optional(),
  sessionCookieName: z.string().min(1),
  sessionCookieSecure: z.boolean().default(false),
  sessionDurationInMinutes: z.number().min(1).default(60),
  consentCookieNamePrefix: z.string().min(1),
  uploadLiabilityCookieName: z.string().min(1),
  announcementCookieNamePrefix: z.string().min(1),
  xFrameOptions: z.enum(['DENY', 'SAMEORIGIN']).nullable().default(null),
  xRoomsAuthSecret: z.string().min(1).nullable().default(null),
  mediaTrashExpiryTimeoutInDays: z.number().min(1).default(365),
  searchRequestExpiryTimeoutInDays: z.number().min(1).default(365),
  documentRequestExpiryTimeoutInDays: z.number().min(1).default(365),
  smtpOptions: anyRequiredValueSchema,
  emailSenderAddress: z.string().min(1),
  adminEmailAddress: z.string().min(1).nullable().default(null),
  emailAddressIgnorePattern: z.string().min(1).nullable(),
  initialUser: z
    .strictObject({
      email: z.string().min(1),
      password: z.string().min(1),
      displayName: z.string().min(1)
    })
    .nullish(),
  basicAuthUsers: z.looseObject({}).default({}),
  plugins: z.array(z.string().min(1)).min(1),
  allowedLicenses: z.array(z.enum(Object.keys(spdxLicenseList))).default(Object.keys(spdxLicenseList)),
  disabledFeatures: z.array(z.enum(FEATURE_TOGGLES)).default([]),
  exposeErrorDetails: z.boolean().default(false),
  disableScheduling: z.boolean().default(false),
  ambConfig: z.strictObject({
    apiKey: z.string().min(1),
    image: z.string().min(1).optional(),
    publisher: z
      .array(z.strictObject({ type: z.enum(['Organization', 'Person']), name: z.string().min(1) }))
      .optional(),
    about: z.array(z.strictObject({ id: z.string().min(1) })).optional()
  }),
  samlAuth: z
    .strictObject({
      decryption: z.strictObject({ pvk: z.string().min(1), cert: z.string().min(1) }),
      identityProviders: z
        .array(
          z.strictObject({
            key: z.string().min(1),
            displayName: z.string().min(1),
            logoUrl: z.string().min(1).nullable().default(null),
            expiryTimeoutInDays: z
              .int()
              .min(1)
              .default(6 * 30),
            metadata: z.strictObject({ url: z.string().min(1), entityId: z.string().min(1) })
          })
        )
        .default(null as never)
    })
    .nullable()
    .default(null)
});

type ServerConfigValues = z.infer<typeof configSchema>;

export type IdentityProvider = NonNullable<ServerConfigValues['samlAuth']>['identityProviders'][number];

type AppConfig = {
  appName: string;
  plugins: string[];
  emailAddressIgnorePattern: string | null;
  ambMetadata?: unknown;
  samlIdentityProviders?: Record<string, unknown>;
};

// Not validated yet, that happens after the values are combined
type EnvironmentValues = Record<string, unknown> & {
  disabledPlugins?: string[];
  ambApiKey?: string;
  samlAuthDecryption?: unknown;
  samlIdentityProviderKeys?: string[];
};

// Combines the values from the environment (environment-config.ts) with the fixed configuration of the
// application (app-config.ts); tests pass their own application configuration
function combineConfigValues(environmentValues: EnvironmentValues, appConfig: AppConfig) {
  const {
    disabledPlugins = [],
    ambApiKey,
    samlAuthDecryption = null,
    samlIdentityProviderKeys = [],
    ...otherValues
  } = environmentValues;

  return {
    ...otherValues,
    appName: appConfig.appName,
    plugins: appConfig.plugins.filter(plugin => !disabledPlugins.includes(plugin)),
    emailAddressIgnorePattern: appConfig.emailAddressIgnorePattern,
    ambConfig: {
      apiKey: ambApiKey,
      ...(appConfig.ambMetadata as object | undefined)
    },
    samlAuth: samlAuthDecryption
      ? {
          decryption: samlAuthDecryption,
          identityProviders: samlIdentityProviderKeys
            .map(key => appConfig.samlIdentityProviders![key])
            .filter(provider => !!provider)
        }
      : null
  };
}

// The values are assigned in the constructor
// biome-ignore lint/correctness/noUnusedVariables: adds the properties of the type to the class below
interface ServerConfig extends ServerConfigValues {}

class ServerConfig {
  constructor(environmentValues: EnvironmentValues = {}, appConfig: AppConfig = APP_CONFIG) {
    const config = parse(combineConfigValues(environmentValues, appConfig), configSchema);

    Object.assign(this, config);
  }

  exportClientConfigValues() {
    return {
      appName: this.appName,
      cdnRootUrl: this.cdnRootUrl,
      disabledFeatures: this.disabledFeatures,
      adminEmailAddress: this.adminEmailAddress,
      consentCookieNamePrefix: this.consentCookieNamePrefix,
      uploadLiabilityCookieName: this.uploadLiabilityCookieName,
      announcementCookieNamePrefix: this.announcementCookieNamePrefix,
      plugins: this.plugins
    };
  }
}

export type ClientConfigValues = ReturnType<ServerConfig['exportClientConfigValues']>;

export default ServerConfig;
