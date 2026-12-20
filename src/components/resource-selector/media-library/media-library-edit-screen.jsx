import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { submitForm } from '../../form.tsx';
import { Button } from '../../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import urlUtils from '../../../utils/url-utils.js';
import { ArrowLeftIcon } from '../../icons/icons.tsx';
import { useService } from '../../container-context.js';
import ClientConfig from '../../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../../utils/source-utils.js';
import MediaLibraryMetadataForm from './media-library-metadata-form.jsx';
import ResourcePreviewWithMetadata from '../shared/resource-preview-with-metadata.jsx';
import { noop } from '../../../utils/noop.ts';

function MediaLibraryEditScreen({ file, onBackClick = noop, onCancelClick = noop, onSaveClick = noop }) {
  const formRef = useRef(null);
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('mediaLibraryEditScreen');

  const handleSaveClick = () => {
    submitForm(formRef.current);
  };

  const renderFileName = () => {
    const accessibleUrl = getAccessibleUrl({ url: file.url, cdnRootUrl: clientConfig.cdnRootUrl });
    return decodeURIComponent(urlUtils.getFileName(accessibleUrl));
  };

  return (
    <div className="u-resource-selector-screen">
      <h3 className="u-resource-selector-screen-headline">{t('editHeadline')}</h3>
      <div className="u-overflow-auto">
        <div className="u-resource-selector-screen-content-rows">
          <div className="u-resource-selector-screen-file-name">{renderFileName()}</div>
          <div className="u-resource-selector-screen-content-split">
            <ResourcePreviewWithMetadata urlOrFile={file.url} size={file.size} />
            <MediaLibraryMetadataForm formRef={formRef} file={file} useOptimizeImages={false} onFinish={onSaveClick} />
          </div>
        </div>
      </div>
      <div className="u-resource-selector-screen-footer">
        <Button variant="outline" onClick={onBackClick}>
          <ArrowLeftIcon aria-label="arrow-left" />
          {t('common:back')}
        </Button>
        <div className="u-resource-selector-screen-footer-buttons">
          <Button variant="outline" onClick={onCancelClick}>
            {t('common:cancel')}
          </Button>
          <Button onClick={handleSaveClick}>{t('common:save')}</Button>
        </div>
      </div>
    </div>
  );
}

MediaLibraryEditScreen.propTypes = {
  file: PropTypes.shape({
    url: PropTypes.string.isRequired,
    size: PropTypes.number.isRequired,
    description: PropTypes.string,
    languages: PropTypes.arrayOf(PropTypes.string),
    licenses: PropTypes.arrayOf(PropTypes.string),
    tags: PropTypes.arrayOf(PropTypes.string)
  }).isRequired,
  onBackClick: PropTypes.func,
  onSaveClick: PropTypes.func,
  onCancelClick: PropTypes.func
};

export default MediaLibraryEditScreen;
