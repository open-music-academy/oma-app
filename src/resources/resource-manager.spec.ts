import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ResourceManager from './resource-manager.ts';

const translationObjectOriginal = {
  loginLogout: {
    login: {
      en: 'Log in',
      de: 'Anmelden'
    },
    logout: {
      en: 'Logout',
      de: 'Abmelden'
    }
  }
};

const translationObjectOverrides = {
  loginLogout: {
    login: {
      de: 'Reinspaziert'
    },
    logout: {
      en: 'Say goodbye'
    }
  }
};

const expectedResourcesOriginal = [
  {
    namespace: 'loginLogout',
    language: 'en',
    resources: {
      login: 'Log in',
      logout: 'Logout'
    }
  },
  {
    namespace: 'loginLogout',
    language: 'de',
    resources: {
      login: 'Anmelden',
      logout: 'Abmelden'
    }
  }
];

const expectedResourcesOverriden = [
  {
    namespace: 'loginLogout',
    language: 'en',
    resources: {
      login: 'Log in',
      logout: 'Say goodbye'
    }
  },
  {
    namespace: 'loginLogout',
    language: 'de',
    resources: {
      login: 'Reinspaziert',
      logout: 'Abmelden'
    }
  }
];

describe('resource-manager', () => {
  describe('when initialized without any translations', () => {
    it('should have no resources', () => {
      const sut = new ResourceManager();
      const result = sut.getResources();
      expect(result).toHaveLength(0);
    });
  });

  describe('when initialized with a translation object', () => {
    it('should have the resources of that translation object', () => {
      const sut = new ResourceManager();
      sut.setResourcesFromTranslations([translationObjectOriginal]);
      const result = sut.getResources();
      expect(result).toEqual(expectedResourcesOriginal);
    });
  });

  describe('when initialized with multiple translation objects', () => {
    it('should have the merged resources of those translation objects', () => {
      const sut = new ResourceManager();
      sut.setResourcesFromTranslations([translationObjectOriginal, translationObjectOverrides]);
      const result = sut.getResources();
      expect(result).toEqual(expectedResourcesOverriden);
    });
  });

  // When i18next-icu cannot format a message, it returns the message itself without any error
  it('formats messages in ICU format', () => {
    const manager = new ResourceManager();
    manager.setResourcesFromTranslations([
      { ratings: { count: { en: '{n, plural, =0 {no ratings} other {# ratings}}' } } }
    ]);
    const i18n = manager.createI18n('en');
    expect(i18n.t('ratings:count', { n: 0 })).toBe('no ratings');
    expect(i18n.t('ratings:count', { n: 2 })).toBe('2 ratings');
  });

  describe('when the languages are loaded on demand', () => {
    const translationFiles = { en: '/translations-en.json', de: '/translations-de.json' };
    const translations: Record<string, object> = {
      '/translations-en.json': { common: { login: 'Log in' } },
      '/translations-de.json': { common: { login: 'Anmelden' } }
    };
    let sut: ResourceManager;

    beforeEach(() => {
      vi.stubGlobal(
        'fetch',
        vi.fn((url: string) =>
          Promise.resolve(Response.json(translations[url] || {}, { status: translations[url] ? 200 : 404 }))
        )
      );
      sut = new ResourceManager();
      sut.setTranslationFiles(translationFiles);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('loads each language once', async () => {
      await sut.ensureLanguageIsLoaded('en');
      await sut.ensureLanguageIsLoaded('en');
      expect(fetch).toHaveBeenCalledExactlyOnceWith('/translations-en.json');
      expect(sut.createI18n('en').t('common:login')).toBe('Log in');
    });

    it('loads a language before it switches to it', async () => {
      await sut.ensureLanguageIsLoaded('en');
      const i18n = sut.createI18n('en');
      await sut.changeLanguage(i18n, 'de');
      expect(i18n.language).toBe('de');
      expect(i18n.t('common:login')).toBe('Anmelden');
    });

    it('keeps the language when the other one cannot be loaded', async () => {
      await sut.ensureLanguageIsLoaded('en');
      const i18n = sut.createI18n('en');
      sut.setTranslationFiles({ de: '/missing.json' });
      await expect(sut.changeLanguage(i18n, 'de')).rejects.toThrow("language 'de' (status 404)");
      expect(i18n.t('common:login')).toBe('Log in');
    });
  });
});
