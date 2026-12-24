import { submitForm } from '../../form.tsx';
import { Button } from '../../ui/button.tsx';
import prettyBytes from 'pretty-bytes';
import Logger from '../../../common/logger.js';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { DropzoneRef } from 'react-dropzone';
import type { ComponentType, RefObject } from 'react';
import type { MediaLibraryItem } from '../shared/types.ts';
import { useLocale } from '../../locale-context.jsx';
import { usePermission } from '../../../ui/hooks.js';
import { IconArrowLeft, IconLoader2 } from '../../icons/icons.tsx';
import permissions from '../../../domain/permissions.js';
import React, { useEffect, useRef, useState } from 'react';
import { FILE_UPLOAD_STATUS } from '../shared/constants.js';
import { handleApiError } from '../../../ui/error-helper.js';
import { replaceItemAt } from '../../../utils/array-utils.js';
import FileEditorScreen from '../shared/file-editor-screen.tsx';
import FilesUploadViewer from '../shared/files-upload-viewer.tsx';
import type { UploadItem } from '../shared/files-upload-viewer.tsx';
import { useSessionAwareApiClient } from '../../../ui/api-helper.js';
import JsMediaLibraryMetadataForm from './media-library-metadata-form.jsx';
import JsMediaLibraryFilesDropzone from './media-library-files-dropzone.jsx';
import MediaLibraryApiClient from '../../../api-clients/media-library-api-client.js';
import { isEditableImageFile, processFileBeforeUpload } from '../../../utils/storage-utils.js';
import { STORAGE_FILE_UPLOAD_COUNT_LIMIT, STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../../domain/constants.js';
import { noop } from '../../../utils/noop.ts';
import {
  resourceSelectorContentSplitClassName,
  resourceSelectorFooterButtonsClassName,
  resourceSelectorFooterClassName,
  resourceSelectorFooterRightAlignedClassName,
  resourceSelectorHeadlineClassName,
  resourceSelectorScreenClassName
} from '../../utility-classes.ts';

const logger = new Logger(import.meta.url);

const STAGE = {
  enterData: 'enter-data',
  editImage: 'edit-image',
  upload: 'upload',
  select: 'select'
} as const;

type Stage = (typeof STAGE)[keyof typeof STAGE];

type FormApi = Parameters<typeof submitForm>[0];

type MetadataValues = {
  shortDescription: string;
  languages: string[];
  licenses: string[];
  allRightsReserved: boolean;
  tags: string[];
  optimizeImages: boolean;
};

type ItemIndexHandler = (index: number) => void;

// JavaScript modules whose inferred prop types are too narrow
const MediaLibraryMetadataForm = JsMediaLibraryMetadataForm as unknown as ComponentType<{
  formRef: RefObject<FormApi | null>;
  disableOptimizeImages: boolean;
  onFinish: (values: MetadataValues) => void;
}>;
const MediaLibraryFilesDropzone = JsMediaLibraryFilesDropzone as unknown as ComponentType<{
  dropzoneRef: RefObject<DropzoneRef | null>;
  uploadItems: UploadItem[];
  readOnly: boolean;
  previewedItemIndex: number;
  uploadLimit: { sizeInBytes: number; fileCount: number } | null;
  onFilesDrop: (files: File[]) => void;
  onEditImageClick: ItemIndexHandler;
  onPreviewItemClick: ItemIndexHandler;
  onClear: () => void;
}>;

const mapToUploadItem = (t: TFunction, uiLocale: string, file: File, allowUnlimitedUpload: boolean): UploadItem => {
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

const mapToUploadItems = (t: TFunction, uiLocale: string, files: File[], allowUnlimitedUpload: boolean) => {
  return files.map(file => mapToUploadItem(t, uiLocale, file, allowUnlimitedUpload));
};

const processFilesBeforeUpload = ({
  items,
  optimizeImages
}: {
  items: UploadItem[];
  optimizeImages: boolean;
}): Promise<File[]> => {
  return Promise.all(
    items.map(item =>
      item.status === FILE_UPLOAD_STATUS.failedValidation
        ? item.file
        : processFileBeforeUpload({ file: item.file, optimizeImages })
    )
  );
};

const DEFAULT_MEDIA_LIBRARY_UPLOAD_SCREEN_INITIAL_FILES: File[] = [];

type MediaLibraryUploadScreenProps = {
  initialFiles?: File[];
  canCancel?: boolean;
  canGoBack?: boolean;
  canSelect?: boolean;
  showHeadline?: boolean;
  uploadButtonText?: string | null;
  onBackClick?: () => void;
  onCancelClick?: () => void;
  onSelectUrl?: (url: string) => void;
  onUploadFinish?: (items: MediaLibraryItem[]) => void;
};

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
}: MediaLibraryUploadScreenProps) {
  const dropzoneRef = useRef<DropzoneRef>(null);
  const formRef = useRef<FormApi>(null);
  const { uiLocale } = useLocale();
  const { t } = useTranslation('mediaLibraryUploadScreen');
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);
  const allowUnlimitedUpload = usePermission(permissions.UPLOAD_WITHOUT_RESTRICTION);

  const [currentStage, setCurrentStage] = useState<Stage>(STAGE.enterData);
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

  const handleDropzoneFilesDrop = (droppedFiles: File[]) => {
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
  }: MetadataValues) => {
    const allItemsFailedValidation = uploadItems.every(item => item.status === FILE_UPLOAD_STATUS.failedValidation);
    if (allItemsFailedValidation) {
      return;
    }

    setCurrentStage(STAGE.upload);

    try {
      const createdMediaLibraryItems: MediaLibraryItem[] = [];
      const processedFiles = await processFilesBeforeUpload({ items: uploadItems, optimizeImages });

      for (let i = 0; i < processedFiles.length; i += 1) {
        const isValidItem = uploadItems[i].status !== FILE_UPLOAD_STATUS.failedValidation;

        if (isValidItem) {
          const file = processedFiles[i];
          const currentItem = { ...uploadItems[i], file, status: FILE_UPLOAD_STATUS.uploading };

          setUploadItems(prevItems => replaceItemAt(prevItems, currentItem, i));

          let updatedItem: UploadItem;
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
              errorMessage: (error as Error).message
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
    submitForm(formRef.current as FormApi);
  };

  const handleSelectButtonClick = () => {
    const createdItem = uploadItems[currentPreviewedItemIndex].createdMediaLibraryItem;
    if (createdItem) {
      onSelectUrl(createdItem.portableUrl);
    }
  };

  const handleDropzoneEditImageClick = (index: number) => {
    setCurrentEditedItemIndex(index);
    setCurrentStage(STAGE.editImage);
  };

  const handleEditorBackClick = () => {
    setCurrentEditedItemIndex(-1);
    setCurrentStage(STAGE.enterData);
  };

  const handleEditorApplyClick = (newFile: File) => {
    setUploadItems(
      uploadItems.map((item, index) =>
        index !== currentEditedItemIndex ? item : { ...item, file: newFile, status: FILE_UPLOAD_STATUS.processed }
      )
    );
    setCurrentEditedItemIndex(-1);
    setCurrentStage(STAGE.enterData);
  };

  const handleDropzonePreviewItemClick = (index: number) => {
    setCurrentPreviewedItemIndex(index);
  };

  const handleDropzoneClear = () => {
    setCurrentPreviewedItemIndex(-1);
    setUploadItems([]);
  };

  const handleUploadViewerItemClick = (index: number) => {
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
      <div className={resourceSelectorScreenClassName}>
        <h3 className={resourceSelectorHeadlineClassName}>
          {!!showHeadline && `${t('common:uploadFinished')} - ${t('common:selectAFile')}`}
        </h3>
        <div className="h-full overflow-auto">
          <FilesUploadViewer
            canEdit={false}
            items={uploadItems}
            showInvalidItems={false}
            previewedItemIndex={currentPreviewedItemIndex}
            onItemClick={handleUploadViewerItemClick}
          />
        </div>

        <div className={resourceSelectorFooterClassName}>
          {!!canGoBack && (
            <Button variant="outline" onClick={onBackClick}>
              <IconArrowLeft />
              {t('common:back')}
            </Button>
          )}
          <div className={resourceSelectorFooterButtonsClassName}>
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
    <div className={resourceSelectorScreenClassName}>
      {!!showHeadline && <h3 className={resourceSelectorHeadlineClassName}>{t('uploadHeadline')}</h3>}
      <div className="h-full overflow-auto">
        <div className={resourceSelectorContentSplitClassName}>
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
      <div className={canGoBack ? resourceSelectorFooterClassName : resourceSelectorFooterRightAlignedClassName}>
        {!!canGoBack && (
          <Button variant="outline" onClick={onBackClick} disabled={isCurrentlyUploading}>
            <IconArrowLeft />
            {t('common:back')}
          </Button>
        )}
        <div className={resourceSelectorFooterButtonsClassName}>
          <Button variant="outline" onClick={onCancelClick} disabled={isCurrentlyUploading}>
            {t('common:cancel')}
          </Button>
          <Button
            onClick={handleUploadClick}
            disabled={uploadItems.every(item => !!item.errorMessage) || isCurrentlyUploading}
          >
            {isCurrentlyUploading ? <IconLoader2 spin /> : null}
            {uploadButtonText || t('common:upload')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default MediaLibraryUploadScreen;
