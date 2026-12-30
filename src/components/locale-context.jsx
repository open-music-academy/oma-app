import dayjs from 'dayjs';
import 'dayjs/locale/de.js';
import duration from 'dayjs/plugin/duration.js';
import relativeTime from 'dayjs/plugin/relativeTime.js';
import localizedFormat from 'dayjs/plugin/localizedFormat.js';
import memoizee from 'memoizee';
import PropTypes from 'prop-types';
import Logger from '../common/logger.ts';
import { handleError } from '../ui/error-helper.js';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { useService } from './container-context.js';
import { NO_BREAK_SPACE } from '../utils/string-utils.ts';
import { setLongLastingCookie } from '../common/cookie.ts';
import ResourceManager from '../resources/resource-manager.ts';
import { UI_LANGUAGE_COOKIE_NAME } from '../domain/constants.ts';
import React, { useMemo, useEffect, useContext } from 'react';
import { SUPPORTED_UI_LANGUAGES, getLocale } from '../resources/ui-language.ts';

const logger = new Logger(import.meta.url);

dayjs.extend(duration);
dayjs.extend(relativeTime);
dayjs.extend(localizedFormat);

// Set for antd's DatePicker (removed in Phase 5); kept as it was, since it is global (see issues.md)
dayjs.locale('de');

const localeContext = React.createContext();

const ActualLocaleProvider = localeContext.Provider;

function createI18n(resourceManager, uiLanguage) {
  return resourceManager.createI18n(uiLanguage);
}

function setUiLanguageCookie(uiLanguage) {
  setLongLastingCookie(UI_LANGUAGE_COOKIE_NAME, uiLanguage);
}

const createUiLanguageAndLocale = memoizee(uiLanguage => {
  const supportedUiLanguages = SUPPORTED_UI_LANGUAGES;
  const uiLocale = getLocale(uiLanguage);
  return { supportedUiLanguages, uiLanguage, uiLocale };
});

export function LocaleProvider({ value, children = null }) {
  const resourceManager = useService(ResourceManager);
  const i18n = useMemo(() => createI18n(resourceManager, value), [resourceManager, value]);

  useEffect(() => {
    if (i18n && i18n.language !== value) {
      i18n.changeLanguage(value);
    }
  }, [i18n, value]);

  useEffect(() => {
    i18n.on('languageChanged', newUiLanguage => {
      if (!SUPPORTED_UI_LANGUAGES.includes(newUiLanguage)) {
        throw new Error(`Not a supported language: ${newUiLanguage}!`);
      }
      setUiLanguageCookie(newUiLanguage);
    });
    return () => i18n.off('languageChanged');
  }, [i18n]);

  return (
    <ActualLocaleProvider value={i18n.language}>
      <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
    </ActualLocaleProvider>
  );
}

LocaleProvider.propTypes = {
  children: PropTypes.node,
  value: PropTypes.string.isRequired
};

// Returns a function that switches the interface to another language, once its translations are loaded
export function useChangeUiLanguage() {
  const { i18n, t } = useTranslation();
  const resourceManager = useService(ResourceManager);

  return async uiLanguage => {
    try {
      await resourceManager.changeLanguage(i18n, uiLanguage);
      return true;
    } catch (error) {
      handleError({ error, logger, t });
      return false;
    }
  };
}

export function useLocale() {
  return createUiLanguageAndLocale(useContext(localeContext));
}

export function useDateFormat() {
  const { uiLanguage, uiLocale } = useLocale();

  return useMemo(() => {
    const dateFormat = uiLocale === 'de-DE' ? 'DD.MM.YYYY' : 'MM/DD/YYYY';
    const dateTimeFormat = `${dateFormat}, HH:mm`;

    const formatDate = (date, localePattern = 'L, LT') =>
      date ? dayjs(date).locale(uiLanguage).format(localePattern) : '';
    const formatDuration = (...args) =>
      args.length
        ? dayjs
            .duration(...args)
            .locale(uiLanguage)
            .humanize()
        : '';

    return {
      formatDate,
      formatDuration,
      dateFormat,
      dateTimeFormat
    };
  }, [uiLanguage, uiLocale]);
}

export function useNumberFormat(
  { minDecimalPlaces = 0, maxDecimalPlaces = 10 } = { minDecimalPlaces: 0, maxDecimalPlaces: 10 }
) {
  const { uiLocale } = useLocale();
  return useMemo(() => {
    const numberFormatter = new Intl.NumberFormat(uiLocale, {
      useGrouping: true,
      minimumFractionDigits: minDecimalPlaces,
      maximumFractionDigits: maxDecimalPlaces
    });
    return value => numberFormatter.format(value);
  }, [uiLocale, minDecimalPlaces, maxDecimalPlaces]);
}

export function useNumberWithUnitFormat({ unit, useGrouping = true }) {
  const { uiLocale } = useLocale();
  return useMemo(() => {
    const unitSeparator = uiLocale === 'de-DE' ? NO_BREAK_SPACE : '';
    const numberFormatter = new Intl.NumberFormat(uiLocale, { useGrouping });
    return value => `${numberFormatter.format(value)}${unitSeparator}${unit}`;
  }, [uiLocale, unit, useGrouping]);
}

// The type for TypeScript callers: without it, the defaults are taken for the only possible values
/** @param {{ decimalPlaces?: number, integerMode?: boolean }} [options] */
export function usePercentageFormat(
  { decimalPlaces = 0, integerMode = false } = { decimalPlaces: 0, integerMode: false }
) {
  const { uiLocale } = useLocale();
  return useMemo(() => {
    const formatter = new Intl.NumberFormat(uiLocale, {
      style: 'percent',
      useGrouping: true,
      minimumFractionDigits: decimalPlaces,
      maximumFractionDigits: decimalPlaces
    });
    return value => formatter.format(integerMode ? value / 100 : value);
  }, [uiLocale, decimalPlaces, integerMode]);
}
