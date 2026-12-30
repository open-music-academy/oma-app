import prettyBytes from 'pretty-bytes';
import { Checkbox } from '../../checkbox.tsx';
import { Button } from '../../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import UsedStorage from '../../used-storage.tsx';
import { useLocale } from '../../locale-context.tsx';
import { IconArrowLeft, IconLoader2 } from '../../icons/icons.tsx';
import { FILE_UPLOAD_STATUS } from '../shared/constants.ts';
import { replaceItemAt } from '../../../utils/array-utils.ts';
import React, { useCallback, useEffect, useState } from 'react';
import FilesUploadViewer from '../shared/files-upload-viewer.tsx';
import type { UploadItem } from '../shared/files-upload-viewer.tsx';
import type { CommonMediaFile } from '../shared/types.ts';
import RoomApiClient from '../../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../../ui/api-helper.ts';
import { STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../../domain/constants.ts';
import { useRoomMediaContext, useSetRoomMediaContext } from '../../room-media-context.tsx';
import { isEditableImageFile, processFileBeforeUpload } from '../../../utils/storage-utils.ts';
import { noop } from '../../../utils/noop.ts';
import {
  resourceSelectorContentClassName,
  resourceSelectorFooterButtonsClassName,
  resourceSelectorFooterClassName,
  resourceSelectorFooterRightAlignedClassName,
  resourceSelectorHeadlineClassName,
  resourceSelectorScreenClassName
} from '../../utility-classes.ts';

const STAGE = {
  uploadNotStarted: 'uploadNotStarted',
  uploading: 'uploading',
  uploadFinished: 'uploadFinished'
} as const;

type Stage = (typeof STAGE)[keyof typeof STAGE];

export type QueuedFile = { file: File; isPristine: boolean };

type RoomMediaUploadItem = UploadItem & { createdRoomMediaItem?: CommonMediaFile | null };

const mapToUploadItem = (t: TFunction, uiLocale: string, file: File, isPristine: boolean): RoomMediaUploadItem => {
  const fileIsTooBig = file.size > STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES;

  const statusIfValid = isPristine ? FILE_UPLOAD_STATUS.pristine : FILE_UPLOAD_STATUS.processed;

  return {
    file,
    status: fileIsTooBig ? FILE_UPLOAD_STATUS.failedValidation : statusIfValid,
    isEditable: isEditableImageFile(file),
    errorMessage: fileIsTooBig
      ? t('common:fileIsTooBig', { limit: prettyBytes(STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES, { locale: uiLocale }) })
      : null
  };
};

const mapToUploadItems = (t: TFunction, uiLocale: string, uploadQueue: QueuedFile[]) => {
  return uploadQueue.map(({ file, isPristine }) => mapToUploadItem(t, uiLocale, file, isPristine));
};

const processFilesBeforeUpload = ({
  items,
  optimizeImages
}: {
  items: RoomMediaUploadItem[];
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

type RoomMediaUploadScreenProps = {
  canGoBack?: boolean;
  canSelectFilesAfterUpload?: boolean;
  uploadQueue: QueuedFile[];
  previewedFileIndex: number;
  onOkClick?: () => void;
  onBackClick?: () => void;
  onCancelClick?: () => void;
  onSelectUrl?: (url: string) => void;
  onFileClick?: (index: number) => void;
  onEditFileClick?: (index: number) => void;
};

function RoomMediaUploadScreen({
  canGoBack = true,
  uploadQueue,
  previewedFileIndex,
  canSelectFilesAfterUpload = true,
  onOkClick = noop,
  onBackClick = noop,
  onCancelClick = noop,
  onSelectUrl = noop,
  onFileClick = noop,
  onEditFileClick = noop
}: RoomMediaUploadScreenProps) {
  const { uiLocale } = useLocale();
  const roomMediaContext = useRoomMediaContext();
  const setRoomMediaContext = useSetRoomMediaContext()!;
  const { t } = useTranslation('roomMediaUploadScreen');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [optimizeImages, setOptimizeImages] = useState(true);
  const [currentStage, setCurrentStage] = useState<Stage>(STAGE.uploadNotStarted);
  const [uploadItems, setUploadItems] = useState(mapToUploadItems(t, uiLocale, uploadQueue));

  const roomId = roomMediaContext?.singleRoomMediaOverview.roomStorage.roomId || null;

  useEffect(() => {
    setOptimizeImages(true);
    setCurrentStage(STAGE.uploadNotStarted);
    setUploadItems(mapToUploadItems(t, uiLocale, uploadQueue));
  }, [uploadQueue, t, uiLocale]);

  useEffect(() => {
    if (currentStage === STAGE.uploadNotStarted) {
      return;
    }
    if (uploadItems[previewedFileIndex].status === FILE_UPLOAD_STATUS.failedValidation) {
      const firstValidItemIndex = uploadItems.findIndex(item => item.status !== FILE_UPLOAD_STATUS.failedValidation);
      onFileClick(firstValidItemIndex);
    }
  }, [currentStage, previewedFileIndex, uploadItems, onFileClick]);

  const ensureCanUpload = useCallback(
    (file: File) => {
      const maxBytes = roomMediaContext?.singleRoomMediaOverview.storagePlan?.maxBytes || 0;
      const usedBytes = roomMediaContext?.singleRoomMediaOverview.usedBytes || 0;
      const availableBytes = Math.max(0, maxBytes - usedBytes);

      if (file.size > availableBytes) {
        throw new Error(t('insufficientPrivateStorge'));
      }
    },
    [t, roomMediaContext]
  );

  const doUpload = useCallback(
    async (itemsToUpload: RoomMediaUploadItem[]) => {
      const allItemsFailedValidation = itemsToUpload.every(item => item.status === FILE_UPLOAD_STATUS.failedValidation);
      if (allItemsFailedValidation) {
        return;
      }

      const processedFiles = await processFilesBeforeUpload({ items: itemsToUpload, optimizeImages });

      for (let i = 0; i < itemsToUpload.length; i += 1) {
        const isValidItem = itemsToUpload[i].status !== FILE_UPLOAD_STATUS.failedValidation;

        if (isValidItem) {
          const file = processedFiles[i];
          const currentItem = { ...itemsToUpload[i], file, status: FILE_UPLOAD_STATUS.uploading };

          setUploadItems(prevItems => replaceItemAt(prevItems, currentItem, i));

          let updatedItem: RoomMediaUploadItem;
          try {
            ensureCanUpload(file);
            const { storagePlan, usedBytes, roomStorage, createdRoomMediaItemId } = await roomApiClient.postRoomMedia({
              roomId: roomId!,
              file
            });

            updatedItem = {
              ...currentItem,
              status: FILE_UPLOAD_STATUS.succeededUpload,
              createdRoomMediaItem:
                roomStorage.roomMediaItems.find((item: CommonMediaFile) => item._id === createdRoomMediaItemId) || null
            };

            setRoomMediaContext(oldContext => ({
              ...oldContext!,
              singleRoomMediaOverview: {
                storagePlan,
                usedBytes,
                roomStorage
              }
            }));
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
    },
    [roomId, roomApiClient, ensureCanUpload, setRoomMediaContext, optimizeImages]
  );

  const handleStartUploadClick = async () => {
    setCurrentStage(STAGE.uploading);
    await doUpload(uploadItems);
    setCurrentStage(STAGE.uploadFinished);
  };

  const handleUploadViewerEditItemClick = (itemIndex: number) => {
    onEditFileClick(itemIndex);
  };

  const handleUploadViewerItemClick = (itemIndex: number) => {
    onFileClick(itemIndex);
  };

  const handleImageOptimizationChange = (event: { target: { checked: boolean } }) => {
    const { checked } = event.target;
    setOptimizeImages(checked);
  };

  const handleSelectButtonClick = () => {
    const createdItem = uploadItems[previewedFileIndex].createdRoomMediaItem;
    if (createdItem) {
      onSelectUrl(createdItem.portableUrl);
    }
  };

  const getUploadStageHeadline = () => {
    switch (currentStage) {
      case STAGE.uploadNotStarted:
        return t('common:mediaFilesSelectedForUpload', { fileCount: uploadItems.length });
      case STAGE.uploading:
        return t('uploading');
      case STAGE.uploadFinished:
        return t('common:uploadFinished');
      default:
        throw new Error(`Invalid stage value: ${currentStage}`);
    }
  };

  return (
    <div className={resourceSelectorScreenClassName}>
      <h3 className={resourceSelectorHeadlineClassName}>{t('headline')}</h3>
      <div className={resourceSelectorContentClassName}>
        <div className="grid h-full grid-cols-[100%] grid-rows-[auto_auto_1fr]">
          {!!roomMediaContext && (
            <div className="mb-5">
              <UsedStorage
                usedBytes={roomMediaContext.singleRoomMediaOverview.usedBytes}
                maxBytes={roomMediaContext.singleRoomMediaOverview.storagePlan?.maxBytes || 0}
                showLabel
              />
            </div>
          )}
          <div className="mb-5">{getUploadStageHeadline()}</div>
          <FilesUploadViewer
            items={uploadItems}
            canEdit={currentStage === STAGE.uploadNotStarted}
            previewedItemIndex={previewedFileIndex}
            showInvalidItems={currentStage === STAGE.uploadNotStarted}
            onItemClick={handleUploadViewerItemClick}
            onEditItemClick={handleUploadViewerEditItemClick}
          />
        </div>
      </div>
      <div>
        <div className="grid h-(--oma-control-height-sm) text-(length:--oma-font-size-sm) [justify-content:end]">
          {currentStage !== STAGE.uploadFinished && (
            <Checkbox
              checked={optimizeImages}
              onChange={handleImageOptimizationChange}
              disabled={currentStage === STAGE.uploading}
            >
              {t('common:optimizeImages')}
            </Checkbox>
          )}
        </div>
        <div className={canGoBack ? resourceSelectorFooterClassName : resourceSelectorFooterRightAlignedClassName}>
          {!!canGoBack && (
            <Button variant="outline" onClick={onBackClick} disabled={currentStage === STAGE.uploading}>
              <IconArrowLeft />
              {t('common:back')}
            </Button>
          )}
          <div className={resourceSelectorFooterButtonsClassName}>
            {(currentStage !== STAGE.uploadFinished || !!canSelectFilesAfterUpload) && (
              <Button variant="outline" onClick={onCancelClick} disabled={currentStage === STAGE.uploading}>
                {t('common:cancel')}
              </Button>
            )}
            {(currentStage === STAGE.uploadNotStarted || currentStage === STAGE.uploading) && (
              <Button
                onClick={handleStartUploadClick}
                disabled={uploadItems.every(item => !!item.errorMessage) || currentStage === STAGE.uploading}
              >
                {currentStage === STAGE.uploading ? <IconLoader2 spin /> : null}
                {t('startUpload')}
              </Button>
            )}
            {currentStage === STAGE.uploadFinished && !!canSelectFilesAfterUpload && (
              <Button
                onClick={handleSelectButtonClick}
                disabled={uploadItems[previewedFileIndex]?.status !== FILE_UPLOAD_STATUS.succeededUpload}
              >
                {t('common:select')}
              </Button>
            )}
            {currentStage === STAGE.uploadFinished && !canSelectFilesAfterUpload && (
              <Button onClick={onOkClick}>{t('common:ok')}</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default RoomMediaUploadScreen;
