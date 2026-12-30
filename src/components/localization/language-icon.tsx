import React from 'react';
import { Tooltip } from '../tooltip.tsx';
import { useLocale } from '../locale-context.tsx';
import { useService } from '../container-context.ts';
import LanguageDataProvider from '../../localization/language-data-provider.ts';

type LanguageIconProps = {
  language: string;
};

export default function LanguageIcon({ language }: LanguageIconProps) {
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
