import type { Settings, SettingsDocument } from '../../ui/client-types.ts';
import Logger from '../../common/logger.ts';
import { useTranslation } from 'react-i18next';
import cloneDeep from '../../utils/clone-deep.ts';
import LicenseSettings from './license-settings.tsx';
import { useService } from '../container-context.ts';
import DocumentSelector from '../document-selector.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import SpecialPageSettings from './special-page-settings.tsx';
import FooterLinksSettings from './footer-links-settings.tsx';
import { Collapse } from '../collapse.tsx';
import { Tabs } from '../tabs.tsx';
import { Spin } from '../spin.tsx';
import { toast } from 'sonner';
import { Button } from '../ui/button.tsx';
import PluginRegistry from '../../plugins/plugin-registry.ts';
import AnnouncementSettings from './announcement-settings.tsx';
import { DASHBOARD_TAB_KEY } from '../../domain/constants.ts';
import HomepageTagsSettings from './homepage-tags-settings.tsx';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import SettingsApiClient from '../../api-clients/settings-api-client.ts';
import HomepageDocumentsSettings from './homepage-documents-settings.tsx';
import React, { useState, useCallback, useEffect, Fragment } from 'react';
import { IconLoader2 } from '../icons/icons.tsx';
import DashboardHelpLinksSettings from './dashboard-help-links-settings.tsx';
import HomepageTrustLogosSettings from './homepage-trust-logos-settings.tsx';
import HomepagePresentationSettings from './homepage-presentation-settings.tsx';
import MarkdownSettingInSupportedLanguages from './markdown-setting-in-supported-languages.tsx';

const logger = new Logger(import.meta.url);

type AdminSettingsTabProps = {
  onDirtyStateChange: (isDirty: boolean) => void;
};

function AdminSettingsTab({ onDirtyStateChange }: AdminSettingsTabProps) {
  const { t } = useTranslation('adminSettingsTab');
  const pluginRegistry = useService(PluginRegistry);
  const settingsApiClient = useSessionAwareApiClient(SettingsApiClient);

  const [settings, setSettings] = useState<Settings>({});
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        const res = await settingsApiClient.getSettings();
        setSettings(res.settings);
      } catch (error) {
        handleApiError({ error, logger, t });
      } finally {
        setIsLoading(false);
      }
    })();
  }, [settingsApiClient, t]);

  useEffect(() => {
    onDirtyStateChange(isDirty);
  }, [isDirty, onDirtyStateChange]);

  const handleChange = useCallback(
    <Key extends keyof Settings>(key: Key, value: Settings[Key]) => {
      setIsDirty(true);
      setSettings(prev => ({ ...prev, [key]: value }));
    },
    [setSettings, setIsDirty]
  );

  const handleAnnouncementChange = useCallback(
    (value: Settings['announcement']) => {
      handleChange('announcement', value);
    },
    [handleChange]
  );

  const handleConsentTextChange = useCallback(
    (value: Settings['consentText']) => {
      handleChange('consentText', value);
    },
    [handleChange]
  );

  const handleHomepageTagsChange = useCallback(
    (value: Settings['homepageTags']) => {
      handleChange('homepageTags', value);
    },
    [handleChange]
  );

  const handleHomepageDocumentsChange = useCallback(
    (value: Settings['homepageDocuments']) => {
      handleChange('homepageDocuments', value);
    },
    [handleChange]
  );

  const handleHomepagePresentationChange = useCallback(
    (value: Settings['homepagePresentation']) => {
      handleChange('homepagePresentation', value);
    },
    [handleChange]
  );

  const handleHomepageTrustLogosChange = useCallback(
    (value: Settings['homepageTrustLogos']) => {
      handleChange('homepageTrustLogos', value);
    },
    [handleChange]
  );

  const handleTemplateDocumentChange = useCallback(
    (documentId: string | null) => {
      handleChange('templateDocument', { documentId: documentId! });
    },
    [handleChange]
  );

  const handleDocumentCategoriesPageChange = useCallback(
    (value: Settings['documentCategoriesPage']) => {
      handleChange('documentCategoriesPage', value);
    },
    [handleChange]
  );

  const handleHelpPageChange = useCallback(
    (value: Settings['helpPage']) => {
      handleChange('helpPage', value);
    },
    [handleChange]
  );

  const handleTermsPageChange = useCallback(
    (value: Settings['termsPage']) => {
      handleChange('termsPage', value);
    },
    [handleChange]
  );

  const handleFooterLinksChange = useCallback(
    (value: Settings['footerLinks']) => {
      handleChange('footerLinks', value);
    },
    [handleChange]
  );

  const handlePluginHelpTextChange = useCallback(
    (pluginType: string, value: Record<string, string>) => {
      const newPluginsHelpTexts = { ...cloneDeep(settings.pluginsHelpTexts), [pluginType]: value };
      handleChange('pluginsHelpTexts', newPluginsHelpTexts);
    },
    [settings, handleChange]
  );

  const handleLicenseChange = useCallback(
    (value: Settings['license']) => {
      handleChange('license', value);
    },
    [handleChange]
  );

  const handleDashboardHelpLinksChange = useCallback(
    (tabKey: string, value: Record<string, SettingsDocument>) => {
      const newHelpLinks = { ...cloneDeep(settings.dashboardHelpLinks), [tabKey]: value };
      handleChange('dashboardHelpLinks', newHelpLinks);
    },
    [settings, handleChange]
  );

  const cleanUpSettings = () => {
    if (settings.announcement) {
      settings.announcement.text = settings.announcement.text.trim();
    }
    if (settings.homepageDocuments) {
      settings.homepageDocuments = settings.homepageDocuments.filter((documentId: string) => !!documentId);
    }
    if (settings.homepageTrustLogos) {
      settings.homepageTrustLogos = settings.homepageTrustLogos.filter(item => !!item.logoUrl!.trim());
    }
    if (settings.footerLinks) {
      for (const language of Object.keys(settings.footerLinks)) {
        settings.footerLinks[language] = settings.footerLinks[language].filter(
          item => item.linkTitle!.trim().length && item.documentId
        );
      }
    }

    return settings;
  };

  const handleSaveButtonClick = async () => {
    try {
      setIsSaving(true);
      const newSettings = cleanUpSettings();
      const res = await settingsApiClient.saveSettings({ settings: newSettings });
      setIsDirty(false);
      setSettings(res.settings);
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="AdminSettingsTab">
      <Spin size="large" spinning={isLoading} delay={500}>
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'panel',
              label: t('announcementHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('announcementInfo')}</div>
                  <AnnouncementSettings announcement={settings.announcement} onChange={handleAnnouncementChange} />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'consent',
              label: t('consentHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('consentInfo')}</div>
                  <MarkdownSettingInSupportedLanguages
                    settingValue={settings.consentText}
                    onChange={handleConsentTextChange}
                  />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'documentCategories',
              label: t('documentCategoriesPageHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('documentCategoriesPageInfo')}</div>
                  <SpecialPageSettings
                    settings={settings.documentCategoriesPage}
                    onChange={handleDocumentCategoriesPageChange}
                  />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'helpPage',
              label: t('helpPageHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('helpPageInfo')}</div>
                  <SpecialPageSettings settings={settings.helpPage} onChange={handleHelpPageChange} />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'termsPage',
              label: t('termsPageHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('termsPageInfo')}</div>
                  <SpecialPageSettings settings={settings.termsPage} onChange={handleTermsPageChange} />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'footerLinks',
              label: t('footerLinksHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('footerLinksInfo')}</div>
                  <FooterLinksSettings footerLinks={settings.footerLinks} onChange={handleFooterLinksChange} />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'homepageTags',
              label: t('homepageTagsHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('homepageTagsInfo')}</div>
                  <HomepageTagsSettings tags={settings.homepageTags} onChange={handleHomepageTagsChange} />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'homepageDocuments',
              label: t('homepageDocumentsHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('homepageDocumentsInfo')}</div>
                  <HomepageDocumentsSettings
                    documentIds={settings.homepageDocuments}
                    onChange={handleHomepageDocumentsChange}
                  />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'homepagePresentation',
              label: t('homepagePresentationHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('homepagePresentationInfo')}</div>
                  <HomepagePresentationSettings
                    settings={settings.homepagePresentation}
                    onChange={handleHomepagePresentationChange}
                  />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'homepageTrustLogos',
              label: t('homepageTrustLogosHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('homepageTrustLogosInfo')}</div>
                  <HomepageTrustLogosSettings
                    settings={settings.homepageTrustLogos}
                    onChange={handleHomepageTrustLogosChange}
                  />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'dashboardHelpLinks',
              label: t('dashboardHelpLinksHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('dashboardHelpLinksInfo')}</div>
                  <Tabs
                    type="line"
                    size="small"
                    items={Object.values(DASHBOARD_TAB_KEY).map(tabKey => ({
                      key: tabKey,
                      label: t(`common:dashboardTab_${tabKey}`),
                      children: (
                        <div className="p-2.5">
                          <DashboardHelpLinksSettings
                            settings={settings.dashboardHelpLinks?.[tabKey]}
                            onChange={value => handleDashboardHelpLinksChange(tabKey, value)}
                          />
                        </div>
                      )
                    }))}
                  />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'templateDocument',
              label: t('templateDocumentHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('templateDocumentInfo')}</div>
                  <div className="flex w-full flex-col justify-stretch">
                    <DocumentSelector
                      documentId={settings.templateDocument?.documentId}
                      onChange={handleTemplateDocumentChange}
                    />
                  </div>
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'plugisHelpTexts',
              label: t('pluginsHelpTextsHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('pluginsHelpTextsInfo')}</div>
                  <Tabs
                    type="line"
                    size="small"
                    items={pluginRegistry.getAllRegisteredPlugins().map(plugin => ({
                      key: plugin.name,
                      label: plugin.info.getDisplayName(t),
                      children: (
                        <div className="p-2.5">
                          <MarkdownSettingInSupportedLanguages
                            settingValue={settings.pluginsHelpTexts?.[plugin.name]}
                            onChange={value => handlePluginHelpTextChange(plugin.name, value)}
                          />
                        </div>
                      )
                    }))}
                  />
                </Fragment>
              )
            }
          ]}
        />
        <Collapse
          className="mt-[30px] first-of-type:mt-0"
          items={[
            {
              key: 'license',
              label: t('licenseHeader'),
              children: (
                <Fragment>
                  <div className="mb-[30px] italic">{t('licenseInfo')}</div>
                  <LicenseSettings license={settings.license} onChange={handleLicenseChange} />
                </Fragment>
              )
            }
          ]}
        />
        <Button onClick={handleSaveButtonClick} className="mt-[30px]" disabled={isLoading || !isDirty || isSaving}>
          {isSaving ? <IconLoader2 spin /> : null}
          {t('common:save')}
        </Button>
      </Spin>
    </div>
  );
}

export default AdminSettingsTab;
