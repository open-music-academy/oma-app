import PropTypes from 'prop-types';
import React, { memo } from 'react';
import { useLocale } from '../locale-context.jsx';
import DocumentSelector from '../document-selector.jsx';
import LanguageIcon from '../localization/language-icon.jsx';
import { settingsDocumentShape } from '../../ui/default-prop-types.js';

const settingsToDisplayList = (supportedUiLanguages, settings = {}) => {
  return supportedUiLanguages.map(uiLanguage => {
    const setting = settings[uiLanguage];
    return {
      key: uiLanguage,
      language: uiLanguage,
      documentId: setting?.documentId || ''
    };
  });
};

const displayListToSettings = pageList => {
  return pageList.reduce((map, item) => {
    map[item.language] = {
      documentId: item.documentId
    };
    return map;
  }, {});
};

const DEFAULT_DASHBOARD_HELP_LINKS_SETTINGS_SETTINGS = {};

function DashboardHelpLinksSettings({ settings = DEFAULT_DASHBOARD_HELP_LINKS_SETTINGS_SETTINGS, onChange }) {
  const { supportedUiLanguages } = useLocale();

  const handleDocumentIdChange = (language, value) => {
    const displayList = settingsToDisplayList(supportedUiLanguages, settings);
    const updatedDisplayList = displayList.map(item =>
      item.language === language ? { ...item, documentId: value } : item
    );
    onChange(displayListToSettings(updatedDisplayList));
  };

  const displayList = settingsToDisplayList(supportedUiLanguages, settings);

  return (
    <div className="DashboardHelpLinksSettings">
      {displayList.map(item => (
        <div
          key={item.key}
          className="mb-[calc(2*var(--oma-control-spacing-wide))] grid grid-cols-[auto_1fr] gap-control-wide last-of-type:mb-0"
        >
          <LanguageIcon language={item.language} />
          <DocumentSelector
            documentId={item.documentId}
            onChange={value => handleDocumentIdChange(item.language, value)}
          />
        </div>
      ))}
    </div>
  );
}

DashboardHelpLinksSettings.propTypes = {
  onChange: PropTypes.func.isRequired,
  settings: PropTypes.objectOf(settingsDocumentShape)
};

export default memo(DashboardHelpLinksSettings);
