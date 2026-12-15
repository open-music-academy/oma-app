import joi from 'joi';
import { APP_CONFIG } from './app-config.js';
import uniqueId from '../utils/unique-id.js';
import spdxLicenseList from 'spdx-license-list';
import { FEATURE_TOGGLES } from '../domain/constants.js';
import { defaultValidationOptions, validate } from '../domain/validation.js';

const configSchema = joi.object({
  appName: joi.string().required(),
  appRootUrl: joi.string().required(),
  port: joi.number().min(1).default(80),
  trustProxy: joi.alternatives(joi.boolean(), joi.number().integer().min(0)).default(false),
  mongoConnectionString: joi.string().required(),
  skipMaintenance: joi.boolean().default(false),
  cdnEndpoint: joi.string().required(),
  cdnRegion: joi.string().required(),
  cdnAccessKey: joi.string().required(),
  cdnSecretKey: joi.string().required(),
  cdnBucketName: joi.string().required(),
  cdnRootUrl: joi.string().required(),
  sessionSecret: joi.string().default(uniqueId.create()),
  sessionCookieDomain: joi.string(),
  sessionCookieName: joi.string().required(),
  sessionCookieSecure: joi.boolean().default(false),
  sessionDurationInMinutes: joi.number().min(1).default(60),
  consentCookieNamePrefix: joi.string().required(),
  uploadLiabilityCookieName: joi.string().required(),
  announcementCookieNamePrefix: joi.string().required(),
  xFrameOptions: joi.string().valid('DENY', 'SAMEORIGIN').allow(null).default(null),
  xRoomsAuthSecret: joi.string().allow(null).default(null),
  mediaTrashExpiryTimeoutInDays: joi.number().min(1).default(365),
  searchRequestExpiryTimeoutInDays: joi.number().min(1).default(365),
  documentRequestExpiryTimeoutInDays: joi.number().min(1).default(365),
  smtpOptions: joi.any().required(),
  emailSenderAddress: joi.string().required(),
  adminEmailAddress: joi.string().allow(null).default(null),
  emailAddressIgnorePattern: joi.string().allow(null).required(),
  initialUser: joi
    .object({
      email: joi.string().required(),
      password: joi.string().required(),
      displayName: joi.string().required()
    })
    .allow(null),
  basicAuthUsers: joi.object().default({}),
  plugins: joi.array().items(joi.string().required()).required(),
  allowedLicenses: joi
    .array()
    .items(joi.string().valid(...Object.keys(spdxLicenseList)))
    .default(Object.keys(spdxLicenseList)),
  disabledFeatures: joi
    .array()
    .items(joi.string().valid(...Object.values(FEATURE_TOGGLES)))
    .default([]),
  exposeErrorDetails: joi.boolean().default(false),
  disableScheduling: joi.boolean().default(false),
  ambConfig: joi
    .object({
      apiKey: joi.string().required(),
      image: joi.string(),
      publisher: joi.array().items(
        joi.object({
          type: joi.string().valid('Organization', 'Person').required(),
          name: joi.string().required()
        })
      ),
      about: joi.array().items(
        joi.object({
          id: joi.string().required()
        })
      )
    })
    .required(),
  samlAuth: joi
    .object({
      decryption: joi
        .object({
          pvk: joi.string().required(),
          cert: joi.string().required()
        })
        .required(),
      identityProviders: joi
        .array()
        .items(
          joi.object({
            key: joi.string().required(),
            displayName: joi.string().required(),
            logoUrl: joi.string().allow(null).default(null),
            expiryTimeoutInDays: joi
              .number()
              .integer()
              .min(1)
              .default(6 * 30),
            metadata: joi
              .object({
                url: joi.string().required(),
                entityId: joi.string().required()
              })
              .required()
          })
        )
        .default(null)
    })
    .allow(null)
    .default(null)
});

// Combines the values from the environment (environment-config.js) with the fixed configuration of the
// application (app-config.js); tests pass their own application configuration
function combineConfigValues(environmentValues, appConfig) {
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
      ...appConfig.ambMetadata
    },
    samlAuth: samlAuthDecryption
      ? {
          decryption: samlAuthDecryption,
          identityProviders: samlIdentityProviderKeys
            .map(key => appConfig.samlIdentityProviders[key])
            .filter(provider => !!provider)
        }
      : null
  };
}

class ServerConfig {
  constructor(environmentValues = {}, appConfig = APP_CONFIG) {
    const validationOptions = {
      ...defaultValidationOptions,
      convert: true,
      noDefaults: false
    };

    const config = validate(combineConfigValues(environmentValues, appConfig), configSchema, validationOptions);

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

export default ServerConfig;
