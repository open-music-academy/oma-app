import type { UiLanguage } from '../../resources/ui-language.ts';
import type { SettingsDocument } from '../../ui/client-types.ts';
import React, { memo } from 'react';
import { useLocale } from '../locale-context.tsx';
import DocumentSelector from '../document-selector.tsx';
import LanguageIcon from '../localization/language-icon.tsx';

const settingsToDisplayList = (
  supportedUiLanguages: readonly UiLanguage[],
  settings: Record<string, SettingsDocument> = {}
) => {
  return supportedUiLanguages.map(uiLanguage => {
    const setting = settings[uiLanguage];
    return {
      key: uiLanguage,
      language: uiLanguage,
      documentId: setting?.documentId || ''
    };
  });
};

const displayListToSettings = (pageList: { language: string; documentId: string }[]) => {
  return pageList.reduce<Record<string, SettingsDocument>>((map, item) => {
    map[item.language] = {
      documentId: item.documentId
    };
    return map;
  }, {});
};

const DEFAULT_DASHBOARD_HELP_LINKS_SETTINGS_SETTINGS = {};

type DashboardHelpLinksSettingsProps = {
  onChange: (settings: Record<string, SettingsDocument>) => void;
  settings?: Record<string, SettingsDocument>;
};

function DashboardHelpLinksSettings({
  settings = DEFAULT_DASHBOARD_HELP_LINKS_SETTINGS_SETTINGS,
  onChange
}: DashboardHelpLinksSettingsProps) {
  const { supportedUiLanguages } = useLocale();

  const handleDocumentIdChange = (language: string, value: string | null) => {
    const displayList = settingsToDisplayList(supportedUiLanguages, settings);
    const updatedDisplayList = displayList.map(item =>
      item.language === language ? { ...item, documentId: value! } : item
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

export default memo(DashboardHelpLinksSettings);
