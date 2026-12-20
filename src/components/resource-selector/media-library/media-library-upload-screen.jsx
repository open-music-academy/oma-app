import PropTypes from 'prop-types';
import { submitForm } from '../../form.tsx';
import { Button } from '../../ui/button.tsx';
import prettyBytes from 'pretty-bytes';
import Logger from '../../../common/logger.js';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../locale-context.jsx';
import { usePermission } from '../../../ui/hooks.js';
import { ArrowLeftIcon, SpinIcon } from '../../icons/icons.tsx';
import permissions from '../../../domain/permissions.js';
import React, { useEffect, useRef, useState } from 'react';
import { FILE_UPLOAD_STATUS } from '../shared/constants.js';
import { handleApiError } from '../../../ui/error-helper.js';
import { replaceItemAt } from '../../../utils/array-utils.js';
import FileEditorScreen from '../shared/file-editor-screen.jsx';
import FilesUploadViewer from '../shared/files-upload-viewer.jsx';
import { browserFileType } from '../../../ui/default-prop-types.js';
import { useSessionAwareApiClient } from '../../../ui/api-helper.js';
import MediaLibraryMetadataForm from './media-library-metadata-form.jsx';
import MediaLibraryFilesDropzone from './media-library-files-dropzone.jsx';
import MediaLibraryApiClient from '../../../api-clients/media-library-api-client.js';
import { isEditableImageFile, processFileBeforeUpload } from '../../../utils/storage-utils.js';
import { STORAGE_FILE_UPLOAD_COUNT_LIMIT, STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../../domain/constants.js';
import { noop } from '../../../utils/noop.ts';

const logger = new Logger(import.meta.url);

const STAGE = {
  enterData: 'enter-data',
  editImage: 'edit-image',
  upload: 'upload',
  select: 'select'
};

const mapToUploadItem = (t, uiLocale, file, allowUnlimitedUpload) => {
  const fileIsTooBig = !allowUnlimitedUpload && file.size > STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES;

  return {
    file,
    isEditable: isEditableImageFile(file),
    status: fileIsTooBig ? FILE_UPLOAD_STATUS.failedValidation : FILE_UPLOAD_STATUS.pristine,
    errorMessage: fileIsTooBig
      ? t('common:fileIsTooBig', { limit: prettyBytes(STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES, { locale: uiLocale }) })
      : null
  };
};

const mapToUploadItems = (t, uiLocale, files, allowUnlimitedUpload) => {
  return files.map(file => mapToUploadItem(t, uiLocale, file, allowUnlimitedUpload));
};

const processFilesBeforeUpload = ({ items, optimizeImages }) => {
  return Promise.all(
    items.map(item =>
      item.status === FILE_UPLOAD_STATUS.failedValidation
        ? item.file
        : processFileBeforeUpload({ file: item.file, optimizeImages })
    )
  );
};

const DEFAULT_MEDIA_LIBRARY_UPLOAD_SCREEN_INITIAL_FILES = [];

function MediaLibraryUploadScreen({
  initialFiles = DEFAULT_MEDIA_LIBRARY_UPLOAD_SCREEN_INITIAL_FILES,
  showHeadline = true,
  canCancel = true,
  canGoBack = true,
  canSelect = true,
  uploadButtonText = null,
  onBackClick = noop,
  onCancelClick = noop,
  onSelectUrl = noop,
  onUploadFinish = noop
}) {
  const dropzoneRef = useRef();
  const formRef = useRef(null);
  const { uiLocale } = useLocale();
  const { t } = useTranslation('mediaLibraryUploadScreen');
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);
  const allowUnlimitedUpload = usePermission(permissions.UPLOAD_WITHOUT_RESTRICTION);

  const [currentStage, setCurrentStage] = useState(STAGE.enterData);
  const [currentEditedItemIndex, setCurrentEditedItemIndex] = useState(-1);
  const [currentPreviewedItemIndex, setCurrentPreviewedItemIndex] = useState(0);
  const [uploadItems, setUploadItems] = useState(mapToUploadItems(t, uiLocale, initialFiles, allowUnlimitedUpload));

  useEffect(() => {
    setCurrentEditedItemIndex(-1);
    setCurrentStage(STAGE.enterData);
    setCurrentPreviewedItemIndex(0);
    setUploadItems(mapToUploadItems(t, uiLocale, initialFiles, allowUnlimitedUpload));
  }, [t, uiLocale, allowUnlimitedUpload, initialFiles]);

  const isCurrentlyUploading = currentStage === STAGE.upload;

  const handleDropzoneFilesDrop = droppedFiles => {
    if (!isCurrentlyUploading && droppedFiles?.length) {
      setCurrentPreviewedItemIndex(0);
      setUploadItems(mapToUploadItems(t, uiLocale, droppedFiles, allowUnlimitedUpload));
    }
  };

  const handleMetadataFormFinish = async ({
    shortDescription,
    languages,
    licenses,
    allRightsReserved,
    tags,
    optimizeImages
  }) => {
    const allItemsFailedValidation = uploadItems.every(item => item.status === FILE_UPLOAD_STATUS.failedValidation);
    if (allItemsFailedValidation) {
      return;
    }

    setCurrentStage(STAGE.upload);

    try {
      const createdMediaLibraryItems = [];
      const processedFiles = await processFilesBeforeUpload({ items: uploadItems, optimizeImages });

      for (let i = 0; i < processedFiles.length; i += 1) {
        const isValidItem = uploadItems[i].status !== FILE_UPLOAD_STATUS.failedValidation;

        if (isValidItem) {
          const file = processedFiles[i];
          const currentItem = { ...uploadItems[i], file, status: FILE_UPLOAD_STATUS.uploading };

          setUploadItems(prevItems => replaceItemAt(prevItems, currentItem, i));

          let updatedItem;
          try {
            const mediaLibraryItem = await mediaLibraryApiClient.createMediaLibraryItem({
              file,
              shortDescription,
              languages,
              licenses,
              allRightsReserved,
              tags
            });

            updatedItem = {
              ...currentItem,
              status: FILE_UPLOAD_STATUS.succeededUpload,
              createdMediaLibraryItem: mediaLibraryItem
            };
            createdMediaLibraryItems.push(mediaLibraryItem);
          } catch (error) {
            updatedItem = {
              ...currentItem,
              status: FILE_UPLOAD_STATUS.failedUpload,
              errorMessage: error.message
            };
          }
          setUploadItems(prevItems => replaceItemAt(prevItems, updatedItem, i));
        }
      }

      if (uploadItems[currentPreviewedItemIndex].status === FILE_UPLOAD_STATUS.failedValidation) {
        const firstValidItemIndex = uploadItems.findIndex(item => item.status !== FILE_UPLOAD_STATUS.failedValidation);
        setCurrentPreviewedItemIndex(firstValidItemIndex);
      }
      onUploadFinish(createdMediaLibraryItems);
      setCurrentStage(STAGE.select);
    } catch (error) {
      handleApiError({ error, logger, t });
    }
  };

  const handleUploadClick = () => {
    submitForm(formRef.current);
  };

  const handleSelectButtonClick = () => {
    onSelectUrl(uploadItems[currentPreviewedItemIndex].createdMediaLibraryItem.portableUrl);
  };

  const handleDropzoneEditImageClick = index => {
    setCurrentEditedItemIndex(index);
    setCurrentStage(STAGE.editImage);
  };

  const handleEditorBackClick = () => {
    setCurrentEditedItemIndex(-1);
    setCurrentStage(STAGE.enterData);
  };

  const handleEditorApplyClick = newFile => {
    setUploadItems(
      uploadItems.map((item, index) =>
        index !== currentEditedItemIndex ? item : { ...item, file: newFile, status: FILE_UPLOAD_STATUS.processed }
      )
    );
    setCurrentEditedItemIndex(-1);
    setCurrentStage(STAGE.enterData);
  };

  const handleDropzonePreviewItemClick = index => {
    setCurrentPreviewedItemIndex(index);
  };

  const handleDropzoneClear = () => {
    setCurrentPreviewedItemIndex(-1);
    setUploadItems([]);
  };

  const handleUploadViewerItemClick = index => {
    setCurrentPreviewedItemIndex(index);
  };

  if (currentStage === STAGE.editImage) {
    return (
      <FileEditorScreen
        file={uploadItems[currentEditedItemIndex].file}
        onCancelClick={onCancelClick}
        onBackClick={handleEditorBackClick}
        onApplyClick={handleEditorApplyClick}
      />
    );
  }

  if (currentStage === STAGE.select) {
    return (
      <div className="u-resource-selector-screen">
        <h3 className="u-resource-selector-screen-headline">
          {!!showHeadline && `${t('common:uploadFinished')} - ${t('common:selectAFile')}`}
        </h3>
        <div className="u-overflow-auto u-full-height">
          <FilesUploadViewer
            canEdit={false}
            items={uploadItems}
            showInvalidItems={false}
            previewedItemIndex={currentPreviewedItemIndex}
            onItemClick={handleUploadViewerItemClick}
          />
        </div>

        <div className="u-resource-selector-screen-footer">
          {!!canGoBack && (
            <Button variant="outline" onClick={onBackClick}>
              <ArrowLeftIcon aria-label="arrow-left" />
              {t('common:back')}
            </Button>
          )}
          <div className="u-resource-selector-screen-footer-buttons">
            {!!canCancel && (
              <Button variant="outline" onClick={onCancelClick}>
                {t('common:cancel')}
              </Button>
            )}
            {!!canSelect && (
              <Button
                disabled={!uploadItems[currentPreviewedItemIndex]?.createdMediaLibraryItem}
                onClick={handleSelectButtonClick}
              >
                {t('common:select')}
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="u-resource-selector-screen">
      {!!showHeadline && <h3 className="u-resource-selector-screen-headline">{t('uploadHeadline')}</h3>}
      <div className="u-overflow-auto u-full-height">
        <div className="u-resource-selector-screen-content-split">
          <MediaLibraryFilesDropzone
            dropzoneRef={dropzoneRef}
            uploadItems={uploadItems}
            readOnly={isCurrentlyUploading}
            previewedItemIndex={currentPreviewedItemIndex}
            uploadLimit={
              allowUnlimitedUpload
                ? null
                : {
                    sizeInBytes: STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES,
                    fileCount: STORAGE_FILE_UPLOAD_COUNT_LIMIT
                  }
            }
            onFilesDrop={handleDropzoneFilesDrop}
            onEditImageClick={handleDropzoneEditImageClick}
            onPreviewItemClick={handleDropzonePreviewItemClick}
            onClear={handleDropzoneClear}
          />
          <MediaLibraryMetadataForm
            formRef={formRef}
            disableOptimizeImages={!uploadItems.some(item => item.isEditable)}
            onFinish={handleMetadataFormFinish}
          />
        </div>
      </div>
      <div
        className={canGoBack ? 'u-resource-selector-screen-footer' : 'u-resource-selector-screen-footer-right-aligned'}
      >
        {!!canGoBack && (
          <Button variant="outline" onClick={onBackClick} disabled={isCurrentlyUploading}>
            <ArrowLeftIcon aria-label="arrow-left" />
            {t('common:back')}
          </Button>
        )}
        <div className="u-resource-selector-screen-footer-buttons">
          <Button variant="outline" onClick={onCancelClick} disabled={isCurrentlyUploading}>
            {t('common:cancel')}
          </Button>
          <Button
            onClick={handleUploadClick}
            disabled={uploadItems.every(item => !!item.errorMessage) || isCurrentlyUploading}
          >
            {isCurrentlyUploading ? <SpinIcon spin aria-label="loading" /> : null}
            {uploadButtonText || t('common:upload')}
          </Button>
        </div>
      </div>
    </div>
  );
}

MediaLibraryUploadScreen.propTypes = {
  initialFiles: PropTypes.arrayOf(browserFileType),
  canCancel: PropTypes.bool,
  canGoBack: PropTypes.bool,
  canSelect: PropTypes.bool,
  showHeadline: PropTypes.bool,
  uploadButtonText: PropTypes.string,
  onBackClick: PropTypes.func,
  onCancelClick: PropTypes.func,
  onSelectUrl: PropTypes.func,
  onUploadFinish: PropTypes.func
};

export default MediaLibraryUploadScreen;
