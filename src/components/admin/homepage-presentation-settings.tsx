import type { UiLanguage } from '../../resources/ui-language.ts';
import type { SettingsHomepagePresentation } from '../../ui/client-types.ts';
import React, { memo } from 'react';
import UrlInput from '../url-input.tsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.tsx';
import DocumentSelector from '../document-selector.tsx';
import LanguageIcon from '../localization/language-icon.tsx';
import { Form, FormItem } from '../form.tsx';

const ensureSettings = (
  supportedUiLanguages: readonly UiLanguage[],
  settings: Record<string, SettingsHomepagePresentation>
) => {
  return supportedUiLanguages.reduce<Record<string, SettingsHomepagePresentation>>((mappedSettings, uiLanguage) => {
    mappedSettings[uiLanguage] = {
      videoSourceUrl: settings[uiLanguage]?.videoSourceUrl || '',
      posterImageSourceUrl: settings[uiLanguage]?.posterImageSourceUrl || '',
      aboutDocumentId: settings[uiLanguage]?.aboutDocumentId || ''
    };
    return mappedSettings;
  }, {});
};

const DEFAULT_HOMEPAGE_PRESENTATION_SETTINGS_SETTINGS = {};

type HomepagePresentationSettingsProps = {
  settings?: Record<string, SettingsHomepagePresentation>;
  onChange: (settings: Record<string, SettingsHomepagePresentation>) => void;
};

function HomepagePresentationSettings({
  settings = DEFAULT_HOMEPAGE_PRESENTATION_SETTINGS_SETTINGS,
  onChange
}: HomepagePresentationSettingsProps) {
  const { supportedUiLanguages } = useLocale();
  const { t } = useTranslation('homepagePresentationSettings');

  const handleVideoSourceUrlChange = (languageCode: string, value: string) => {
    const newSettings = ensureSettings(supportedUiLanguages, settings);
    newSettings[languageCode].videoSourceUrl = value;
    onChange(newSettings);
  };

  const handlePosterImageSourceUrlChange = (languageCode: string, value: string) => {
    const newSettings = ensureSettings(supportedUiLanguages, settings);
    newSettings[languageCode].posterImageSourceUrl = value;
    onChange(newSettings);
  };

  const handleAboutDocumentIdChange = (languageCode: string, value: string | null) => {
    const newSettings = ensureSettings(supportedUiLanguages, settings);
    newSettings[languageCode].aboutDocumentId = value!;
    onChange(newSettings);
  };

  const renderInputsForLanguage = (languageCode: string) => {
    const settingsItem = settings[languageCode];
    return (
      <div key={languageCode}>
        <div className="mb-[15px]">
          <LanguageIcon language={languageCode} />
        </div>
        <FormItem columns="full" label={t('videoSourceUrl')}>
          <UrlInput
            value={settingsItem?.videoSourceUrl}
            onChange={value => handleVideoSourceUrlChange(languageCode, value)}
          />
        </FormItem>
        <FormItem columns="full" label={t('common:posterImageUrl')}>
          <UrlInput
            value={settingsItem?.posterImageSourceUrl}
            onChange={value => handlePosterImageSourceUrlChange(languageCode, value)}
          />
        </FormItem>
        <FormItem columns="full" label={t('aboutDocument')}>
          <DocumentSelector
            documentId={settingsItem?.aboutDocumentId}
            onChange={value => handleAboutDocumentIdChange(languageCode, value)}
          />
        </FormItem>
      </div>
    );
  };

  return (
    <Form className="HomepagePresentationSettings grid gap-10">
      {supportedUiLanguages.map(renderInputsForLanguage)}
    </Form>
  );
}

export default memo(HomepagePresentationSettings);
