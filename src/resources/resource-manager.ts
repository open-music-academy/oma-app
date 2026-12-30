import icu from 'i18next-icu';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { SUPPORTED_UI_LANGUAGES } from './ui-language.ts';

const DEFAULT_NAMESPACE = 'default';

class ResourceManager {
  constructor() {
    this._resources = [];
    this._translationFiles = {};
  }

  // Browser only: the URLs of the translation files by language, for loading a language on demand
  setTranslationFiles(translationFiles) {
    this._translationFiles = translationFiles;
  }

  async ensureLanguageIsLoaded(language) {
    if (this._resources.some(bundle => bundle.language === language)) {
      return;
    }

    const response = await fetch(this._translationFiles[language]);
    if (!response.ok) {
      throw new Error(`Could not load the translations for language '${language}' (status ${response.status})`);
    }

    const resourcesByNamespace = await response.json();
    this._resources = [
      ...this._resources.filter(bundle => bundle.language !== language),
      ...Object.entries(resourcesByNamespace).map(([namespace, resources]) => ({ namespace, language, resources }))
    ];
  }

  // Switches to a language that may not be loaded yet
  async changeLanguage(i18n, language) {
    await this.ensureLanguageIsLoaded(language);
    this._addResourceBundles(i18n, language);
    await i18n.changeLanguage(language);
  }

  _addResourceBundles(i18n, language) {
    this._resources
      .filter(bundle => bundle.language === language && !i18n.hasResourceBundle(language, bundle.namespace))
      .forEach(bundle => i18n.addResourceBundle(language, bundle.namespace, bundle.resources));
  }

  getResources() {
    return this._resources;
  }

  setResourcesFromTranslations(translationObjects) {
    const resultMap = new Map();

    for (const translationObject of translationObjects) {
      for (const [namespace, keys] of Object.entries(translationObject)) {
        for (const [key, languages] of Object.entries(keys)) {
          for (const [language, value] of Object.entries(languages)) {
            const resultMapKey = `${language}|${namespace}`;
            let bundle = resultMap.get(resultMapKey);
            if (!bundle) {
              bundle = { namespace, language, resources: {} };
              resultMap.set(resultMapKey, bundle);
            }
            bundle.resources[key] = value;
          }
        }
      }
    }

    this._resources = [...resultMap.values()];
  }

  createI18n(initialLanguage) {
    const instance = createInstance();
    instance.use(initReactI18next);
    instance.use(icu);
    instance.init({
      resources: {},
      lng: initialLanguage,
      supportedLngs: SUPPORTED_UI_LANGUAGES,
      defaultNS: DEFAULT_NAMESPACE,
      keySeparator: false,
      interpolation: {
        escapeValue: false
      },
      initAsync: false
    });
    SUPPORTED_UI_LANGUAGES.forEach(language => this._addResourceBundles(instance, language));
    return instance;
  }
}

export default ResourceManager;
