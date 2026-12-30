import languageDataEn from './language-data-en.ts';
import languageDataDe from './language-data-de.ts';

export type LanguageData = {
  name: string;
  code: string;
  flag: string;
};

const languageDataMap: Record<string, Record<string, LanguageData>> = {
  en: languageDataEn,
  de: languageDataDe
};

class LanguageDataProvider {
  _getRawData(inWhichLanguage: string) {
    const data = languageDataMap[inWhichLanguage];
    if (!data) {
      throw new Error(`Language data for '${inWhichLanguage}' is not available`);
    }

    return data;
  }

  getAllLanguageData(inWhichLanguage: string) {
    return this._getRawData(inWhichLanguage);
  }

  getLanguageData(forLanguage: string, inWhichLanguage: string) {
    return this._getRawData(inWhichLanguage)[forLanguage];
  }
}

export default LanguageDataProvider;
