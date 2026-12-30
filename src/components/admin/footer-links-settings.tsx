import type { SettingsDocument } from '../../ui/client-types.ts';
import React, { memo } from 'react';
import { useLocale } from '../locale-context.tsx';
import LanguageIcon from '../localization/language-icon.tsx';
import SettingsDocumentsTable from './settings-documents-table.tsx';

const DEFAULT_FOOTER_LINKS_SETTINGS_FOOTER_LINKS = {};

type FooterLinksSettingsProps = {
  footerLinks?: Record<string, SettingsDocument[]>;
  onChange: (footerLinks: Record<string, SettingsDocument[]>) => void;
};

function FooterLinksSettings({
  footerLinks = DEFAULT_FOOTER_LINKS_SETTINGS_FOOTER_LINKS,
  onChange
}: FooterLinksSettingsProps) {
  const { supportedUiLanguages } = useLocale();

  const handleChange = (lang: string, items: SettingsDocument[]) => {
    const updatedFooterLinks = supportedUiLanguages.reduce<Record<string, SettingsDocument[]>>((map, sl) => {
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

export default memo(FooterLinksSettings);
