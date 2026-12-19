import PropTypes from 'prop-types';
import React, { memo } from 'react';
import { useLocale } from '../locale-context.jsx';
import LanguageIcon from '../localization/language-icon.jsx';
import SettingsDocumentsTable from './settings-documents-table.jsx';
import { settingsDocumentShape } from '../../ui/default-prop-types.js';

const DEFAULT_FOOTER_LINKS_SETTINGS_FOOTER_LINKS = {};

function FooterLinksSettings({ footerLinks = DEFAULT_FOOTER_LINKS_SETTINGS_FOOTER_LINKS, onChange }) {
  const { supportedUiLanguages } = useLocale();

  const handleChange = (lang, items) => {
    const updatedFooterLinks = supportedUiLanguages.reduce((map, sl) => {
      map[sl] = sl !== lang ? footerLinks?.[sl] || [] : items;
      return map;
    }, {});
    onChange(updatedFooterLinks);
  };

  return (
    <div>
      {supportedUiLanguages.map((uiLanguageCode, index) => (
        <React.Fragment key={uiLanguageCode}>
          {index !== 0 && <br />}
          <h3>
            <LanguageIcon language={uiLanguageCode} />
          </h3>
          <SettingsDocumentsTable
            settingsDocuments={footerLinks?.[uiLanguageCode] || []}
            onChange={items => handleChange(uiLanguageCode, items)}
          />
        </React.Fragment>
      ))}
    </div>
  );
}

FooterLinksSettings.propTypes = {
  footerLinks: PropTypes.objectOf(PropTypes.arrayOf(settingsDocumentShape)),
  onChange: PropTypes.func.isRequired
};

export default memo(FooterLinksSettings);
