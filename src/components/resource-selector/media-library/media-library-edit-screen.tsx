import React, { useRef } from 'react';
import type { ComponentType, RefObject } from 'react';
import type { MediaLibraryItem } from '../shared/types.ts';
import { submitForm } from '../../form.tsx';
import { Button } from '../../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import urlUtils from '../../../utils/url-utils.js';
import { IconArrowLeft } from '../../icons/icons.tsx';
import { useService } from '../../container-context.js';
import ClientConfig from '../../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../../utils/source-utils.js';
import JsMediaLibraryMetadataForm from './media-library-metadata-form.jsx';
import ResourcePreviewWithMetadata from '../shared/resource-preview-with-metadata.tsx';
import { noop } from '../../../utils/noop.ts';
import {
  resourceSelectorContentRowsClassName,
  resourceSelectorContentSplitClassName,
  resourceSelectorFileNameClassName,
  resourceSelectorFooterButtonsClassName,
  resourceSelectorFooterClassName,
  resourceSelectorHeadlineClassName,
  resourceSelectorScreenClassName
} from '../../utility-classes.ts';

type FormApi = Parameters<typeof submitForm>[0];

// A JavaScript module whose inferred prop types are too narrow
const MediaLibraryMetadataForm = JsMediaLibraryMetadataForm as unknown as ComponentType<{
  formRef: RefObject<FormApi | null>;
  file: MediaLibraryItem;
  useOptimizeImages: boolean;
  onFinish: (values: unknown) => void;
}>;

type MediaLibraryEditScreenProps = {
  file: MediaLibraryItem;
  onBackClick?: () => void;
  onCancelClick?: () => void;
  onSaveClick?: (values: unknown) => void;
};

function MediaLibraryEditScreen({
  file,
  onBackClick = noop,
  onCancelClick = noop,
  onSaveClick = noop
}: MediaLibraryEditScreenProps) {
  const formRef = useRef<FormApi>(null);
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('mediaLibraryEditScreen');

  const handleSaveClick = () => {
    submitForm(formRef.current as FormApi);
  };

  const renderFileName = () => {
    const accessibleUrl = getAccessibleUrl({ url: file.url, cdnRootUrl: clientConfig.cdnRootUrl });
    return decodeURIComponent(urlUtils.getFileName(accessibleUrl));
  };

  return (
    <div className={resourceSelectorScreenClassName}>
      <h3 className={resourceSelectorHeadlineClassName}>{t('editHeadline')}</h3>
      <div className="overflow-auto">
        <div className={resourceSelectorContentRowsClassName}>
          <div className={resourceSelectorFileNameClassName}>{renderFileName()}</div>
          <div className={resourceSelectorContentSplitClassName}>
            <ResourcePreviewWithMetadata urlOrFile={file.url} size={file.size} />
            <MediaLibraryMetadataForm formRef={formRef} file={file} useOptimizeImages={false} onFinish={onSaveClick} />
          </div>
        </div>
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
          <Button onClick={handleSaveClick}>{t('common:save')}</Button>
        </div>
      </div>
    </div>
  );
}

export default MediaLibraryEditScreen;
