import React from 'react';
import type { ComponentType } from 'react';
import type { CommonMediaFile, MediaLibraryItem, WikimediaFile } from './types.ts';
import { Button } from '../../ui/button.tsx';
import ResourceUrl from './resource-url.jsx';
import { useTranslation } from 'react-i18next';
import urlUtils from '../../../utils/url-utils.js';
import { IconArrowLeft } from '../../icons/icons.tsx';
import { useService } from '../../container-context.js';
import ClientConfig from '../../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../../utils/source-utils.js';
import ResourcePreviewWithMetadata from './resource-preview-with-metadata.tsx';
import JsMediaLibraryMetadataDisplay from '../media-library/media-library-metadata-display.jsx';
import {
  resourceSelectorContentRowsClassName,
  resourceSelectorContentSplitClassName,
  resourceSelectorFileNameClassName,
  resourceSelectorFooterButtonsClassName,
  resourceSelectorFooterClassName,
  resourceSelectorHeadlineClassName,
  resourceSelectorScreenClassName
} from '../../utility-classes.ts';

// A JavaScript module whose inferred prop types are too narrow
const MediaLibraryMetadataDisplay = JsMediaLibraryMetadataDisplay as unknown as ComponentType<{
  mediaLibraryItem: MediaLibraryItem;
}>;

type ResourcePreviewScreenProps = {
  file: CommonMediaFile | MediaLibraryItem | WikimediaFile;
  renderMediaLibraryMetadata?: boolean;
  onBackClick: () => void;
  onCancelClick: () => void;
  onSelectClick: () => void;
};

function ResourcePreviewScreen({
  file,
  renderMediaLibraryMetadata = false,
  onBackClick,
  onCancelClick,
  onSelectClick
}: ResourcePreviewScreenProps) {
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('resourcePreviewScreen');

  const renderFileName = () => {
    const accessibleUrl = getAccessibleUrl({ url: file.url, cdnRootUrl: clientConfig.cdnRootUrl });
    return decodeURIComponent(urlUtils.getFileName(accessibleUrl));
  };

  return (
    <div className={resourceSelectorScreenClassName}>
      <h3 className={resourceSelectorHeadlineClassName}>{t('headline')}</h3>
      <div className="overflow-auto">
        {!!renderMediaLibraryMetadata && (
          <div className={resourceSelectorContentRowsClassName}>
            <div className={resourceSelectorFileNameClassName}>{renderFileName()}</div>
            <div className={resourceSelectorContentSplitClassName}>
              <ResourcePreviewWithMetadata urlOrFile={file.url} size={file.size} />
              <MediaLibraryMetadataDisplay mediaLibraryItem={file as MediaLibraryItem} />
            </div>
            <ResourceUrl url={file.url} />
          </div>
        )}
        {!renderMediaLibraryMetadata && (
          <ResourcePreviewWithMetadata urlOrFile={file.url} size={file.size} showName showUrl />
        )}
      </div>

      <div className={resourceSelectorFooterClassName}>
        <Button variant="outline" onClick={onBackClick}>
          <IconArrowLeft />
          {t('common:back')}
        </Button>
        <div className={resourceSelectorFooterButtonsClassName}>
          <Button variant="outline" onClick={onCancelClick}>
            {t('common:cancel')}
          </Button>
          <Button onClick={onSelectClick}>{t('common:select')}</Button>
        </div>
      </div>
    </div>
  );
}

export default ResourcePreviewScreen;
