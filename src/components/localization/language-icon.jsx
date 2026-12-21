import React from 'react';
import { Tooltip } from '../tooltip.tsx';
import PropTypes from 'prop-types';
import { useLocale } from '../locale-context.jsx';
import { useService } from '../container-context.js';
import LanguageDataProvider from '../../localization/language-data-provider.js';

export default function LanguageIcon({ language }) {
  const { uiLanguage } = useLocale();
  const languageDataProvider = useService(LanguageDataProvider);
  const { name: languageName } = languageDataProvider.getLanguageData(language, uiLanguage);

  return (
    <Tooltip title={languageName}>
      <div className="LanguageIcon flex size-8 cursor-help items-center justify-center rounded-[50%] border border-foreground-secondary text-(length:--oma-font-size-xs) text-foreground-secondary">
        {language.toUpperCase()}
      </div>
    </Tooltip>
  );
}

LanguageIcon.propTypes = {
  language: PropTypes.string.isRequired
};
