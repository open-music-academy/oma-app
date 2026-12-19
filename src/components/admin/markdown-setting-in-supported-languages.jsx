import React from 'react';
import PropTypes from 'prop-types';
import { useLocale } from '../locale-context.jsx';
import MarkdownInput from '../markdown-input.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import LanguageIcon from '../localization/language-icon.jsx';

const DEFAULT_MARKDOWN_SETTING_IN_SUPPORTED_LANGUAGES_SETTING_VALUE = {};

function MarkdownSettingInSupportedLanguages({
  settingValue = DEFAULT_MARKDOWN_SETTING_IN_SUPPORTED_LANGUAGES_SETTING_VALUE,
  onChange
}) {
  const { supportedUiLanguages } = useLocale();

  const handleSettingTextChanged = (lang, value) => {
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

MarkdownSettingInSupportedLanguages.propTypes = {
  onChange: PropTypes.func.isRequired,
  settingValue: PropTypes.objectOf(PropTypes.string)
};

export default MarkdownSettingInSupportedLanguages;
