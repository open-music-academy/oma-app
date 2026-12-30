import React from 'react';
import { useLocale } from '../locale-context.tsx';
import MarkdownInput from '../markdown-input.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import LanguageIcon from '../localization/language-icon.tsx';

const DEFAULT_MARKDOWN_SETTING_IN_SUPPORTED_LANGUAGES_SETTING_VALUE = {};

type MarkdownSettingInSupportedLanguagesProps = {
  onChange: (settingValue: Record<string, string>) => void;
  settingValue?: Record<string, string>;
};

function MarkdownSettingInSupportedLanguages({
  settingValue = DEFAULT_MARKDOWN_SETTING_IN_SUPPORTED_LANGUAGES_SETTING_VALUE,
  onChange
}: MarkdownSettingInSupportedLanguagesProps) {
  const { supportedUiLanguages } = useLocale();

  const handleSettingTextChanged = (lang: string, value: string) => {
    const updatedSettingValue = cloneDeep(settingValue);
    updatedSettingValue[lang] = value;
    onChange(updatedSettingValue);
  };

  return (
    <div>
      {supportedUiLanguages.map((uiLanguageCode, index) => (
        <React.Fragment key={uiLanguageCode}>
          {index !== 0 && <br />}
          <h5>
            <LanguageIcon language={uiLanguageCode} />
          </h5>
          <MarkdownInput
            preview
            value={settingValue?.[uiLanguageCode] || ''}
            onChange={event => handleSettingTextChanged(uiLanguageCode, event.target.value)}
          />
        </React.Fragment>
      ))}
    </div>
  );
}

export default MarkdownSettingInSupportedLanguages;
