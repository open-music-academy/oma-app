import type { MediaLibraryItemMetadata } from '../shared/types.ts';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../locale-context.tsx';
import { useService } from '../../container-context.ts';
import LanguageDataProvider from '../../../localization/language-data-provider.ts';

type MediaLibraryMetadataDisplayProps = {
  mediaLibraryItem: MediaLibraryItemMetadata;
};

function MediaLibraryMetadataDisplay({ mediaLibraryItem }: MediaLibraryMetadataDisplayProps) {
  const { t } = useTranslation();
  const { uiLanguage } = useLocale();
  const languageDataProvider = useService(LanguageDataProvider);

  const renderLanguages = () => {
    return mediaLibraryItem.languages
      .map(language => {
        const { name } = languageDataProvider.getLanguageData(language, uiLanguage);
        return name;
      })
      .join(', ');
  };

  const renderMissingData = () => <i>{t('common:missingDataPlaceholder')}</i>;

  const renderAllRightsReserved = () => <i>{t('common:allRightsReserved')}</i>;

  return (
    <div className="MediaLibraryMetadataDisplay grid grid-flow-row gap-content p-content">
      <div>
        <b>{t('common:shortDescription')}</b>
        <div>{mediaLibraryItem.shortDescription || renderMissingData()}</div>
      </div>
      <div>
        <b>{t('common:languages')}</b>
        <div>{renderLanguages() || renderMissingData()}</div>
      </div>
      <div>
        <b>{t('common:licenses')}</b>
        <div>
          {mediaLibraryItem.allRightsReserved ? renderAllRightsReserved() : mediaLibraryItem.licenses.join(', ')}
        </div>
      </div>
      <div>
        <b>{t('common:tags')}</b>
        <div>{mediaLibraryItem.tags.join(', ')}</div>
      </div>
    </div>
  );
}

export default MediaLibraryMetadataDisplay;
