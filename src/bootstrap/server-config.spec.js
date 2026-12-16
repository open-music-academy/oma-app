import ServerConfig from './server-config.js';
import { APP_CONFIG } from './app-config.js';
import { describe, expect, it } from 'vitest';

const environmentValues = {
  appRootUrl: 'http://localhost:3000',
  mongoConnectionString: 'mongodb://localhost:27017/db',
  cdnEndpoint: 'http://localhost:9000',
  cdnRegion: 'eu-central-1',
  cdnAccessKey: 'access-key',
  cdnSecretKey: 'secret-key',
  cdnBucketName: 'bucket',
  cdnRootUrl: 'http://localhost:9000/bucket',
  sessionCookieName: 'SESSION_ID',
  consentCookieNamePrefix: 'CONSENT',
  uploadLiabilityCookieName: 'LIABILITY',
  announcementCookieNamePrefix: 'ANNOUNCEMENT',
  smtpOptions: 'smtp://localhost:8025',
  emailSenderAddress: 'sender@example.com',
  ambApiKey: 'amb-api-key'
};

describe('server-config', () => {
  describe('when created from the environment values', () => {
    const sut = new ServerConfig(environmentValues);

    it('takes the fixed values from the application configuration', () => {
      expect(sut.appName).toBe(APP_CONFIG.appName);
      expect(sut.plugins).toStrictEqual(APP_CONFIG.plugins);
      expect(sut.emailAddressIgnorePattern).toBe(APP_CONFIG.emailAddressIgnorePattern);
    });

    it('combines the AMB API key with the AMB metadata', () => {
      expect(sut.ambConfig).toStrictEqual({ apiKey: 'amb-api-key', ...APP_CONFIG.ambMetadata });
    });

    it('disables SAML authentication', () => {
      expect(sut.samlAuth).toBeNull();
    });
  });

  describe('when some plugins are disabled', () => {
    it('leaves them out and keeps the order of the others', () => {
      const sut = new ServerConfig({ ...environmentValues, disabledPlugins: ['image', 'iframe'] });
      expect(sut.plugins).toStrictEqual(APP_CONFIG.plugins.filter(plugin => plugin !== 'image' && plugin !== 'iframe'));
    });
  });

  describe('when SAML decryption keys and identity provider keys are given', () => {
    it('enables the known identity providers in the given order', () => {
      const sut = new ServerConfig({
        ...environmentValues,
        samlAuthDecryption: { pvk: 'pvk', cert: 'cert' },
        samlIdentityProviderKeys: ['hfmn', 'unknown', 'hfmutm']
      });
      expect(sut.samlAuth).toStrictEqual({
        decryption: { pvk: 'pvk', cert: 'cert' },
        identityProviders: [APP_CONFIG.samlIdentityProviders.hfmn, APP_CONFIG.samlIdentityProviders.hfmutm]
      });
    });
  });

  describe('when the AMB API key is missing', () => {
    it('throws an error', () => {
      const { ambApiKey, ...valuesWithoutAmbApiKey } = environmentValues;
      expect(ambApiKey).toBeTruthy();
      expect(() => new ServerConfig(valuesWithoutAmbApiKey)).toThrow(
        'ambConfig.apiKey: Invalid input: expected string, received undefined'
      );
    });
  });

  describe('when an application configuration is given', () => {
    it('uses it instead of the configuration of the application', () => {
      const sut = new ServerConfig(environmentValues, {
        ...APP_CONFIG,
        appName: 'test',
        plugins: ['markdown'],
        ambMetadata: {}
      });
      expect(sut.appName).toBe('test');
      expect(sut.plugins).toStrictEqual(['markdown']);
      expect(sut.ambConfig).toStrictEqual({ apiKey: 'amb-api-key' });
    });
  });
});
