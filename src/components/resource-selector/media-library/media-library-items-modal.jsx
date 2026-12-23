import PropTypes from 'prop-types';
import Logger from '../../../common/logger.js';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useRef, useState } from 'react';
import { IconLoader2 } from '../../icons/icons.tsx';
import ResourceUrl from '../shared/resource-url.jsx';
import { submitForm } from '../../form.tsx';
import { Modal } from '../../modal.tsx';
import { toast } from 'sonner';
import { Button } from '../../ui/button.tsx';
import { useIsMounted } from '../../../ui/hooks.js';
import { handleApiError } from '../../../ui/error-helper.js';
import { useSessionAwareApiClient } from '../../../ui/api-helper.js';
import MediaLibraryUploadScreen from './media-library-upload-screen.jsx';
import MediaLibraryMetadataForm from './media-library-metadata-form.jsx';
import MediaLibraryMetadataDisplay from './media-library-metadata-display.jsx';
import MediaLibraryApiClient from '../../../api-clients/media-library-api-client.js';
import ResourcePreviewWithMetadata from '../shared/resource-preview-with-metadata.jsx';
import { mediaLibraryItemShape, mediaTrashItemWithOptionalOriginalItemShape } from '../../../ui/default-prop-types.js';
import { noop } from '../../../utils/noop.ts';
import { modalClassName } from '../../utility-classes.ts';

const logger = new Logger(import.meta.url);

export const MEDIA_LIBRARY_ITEMS_MODAL_MODE = {
  none: 'none',
  create: 'create',
  update: 'update',
  preview: 'preview',
  trashPreview: 'trashPreview'
};

const modesRequiringMediaLibraryItem = [MEDIA_LIBRARY_ITEMS_MODAL_MODE.preview, MEDIA_LIBRARY_ITEMS_MODAL_MODE.update];

function MediaLibaryItemsModal({
  mode,
  isOpen,
  mediaTrashItem = null,
  mediaLibraryItem = null,
  onCreated = noop,
  onUpdated = noop,
  onClose
}) {
  const { t } = useTranslation();
  const isMounted = useIsMounted();
  const updateFormRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isFinishedUploading, setIsFinishedUploading] = useState(false);
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);

  if (!!isVisible && modesRequiringMediaLibraryItem.includes(mode) && !mediaLibraryItem) {
    throw new Error(`mediaLibraryItem needs to be provided in '${mode}' mode!`);
  }

  useEffect(() => {
    if (!isOpen) {
      setIsUpdating(false);
      setIsFinishedUploading(false);
      return;
    }

    setIsVisible(true);
  }, [t, isOpen, mode]);

  useEffect(() => {
    if (isOpen && isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.update) {
      updateFormRef.current?.reset();
    }
  }, [isOpen, isVisible, mode]);

  const handleUpdateSaveClick = () => {
    submitForm(updateFormRef.current);
  };

  const handleFormUpdateFinish = async ({ shortDescription, languages, licenses, allRightsReserved, tags }) => {
    try {
      setIsUpdating(true);
      const updatedMediaLibraryItem = await mediaLibraryApiClient.updateMediaLibraryItem({
        mediaLibraryItemId: mediaLibraryItem._id,
        shortDescription,
        languages,
        licenses,
        allRightsReserved,
        tags
      });

      toast.success(t('common:changesSavedSuccessfully'));
      onUpdated(updatedMediaLibraryItem);
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancelUploadClick = () => {
    onClose();
  };

  const handleUploadFinish = createdMediaLibraryItems => {
    toast.success(t('common:changesSavedSuccessfully'));
    setIsFinishedUploading(true);
    onCreated(createdMediaLibraryItems);
  };

  const handleAfterOpenChange = open => {
    if (!open) {
      setIsVisible(false);
    }
  };

  const getDialogTitle = () => {
    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.create) {
      return isFinishedUploading ? t('common:createdMediaCenterItems') : t('common:create');
    }
    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.preview) {
      return t('common:preview');
    }
    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.update) {
      return t('common:edit');
    }
    return null;
  };

  const getDialogContent = () => {
    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.create) {
      return (
        <div className="MediaLibaryItemsModal relative h-[70vh]">
          <MediaLibraryUploadScreen
            canCancel={!isFinishedUploading}
            canGoBack={false}
            canSelect={false}
            showHeadline={false}
            uploadButtonText={t('common:create')}
            onCancelClick={handleCancelUploadClick}
            onUploadFinish={handleUploadFinish}
          />
        </div>
      );
    }

    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.preview) {
      return (
        <div className="MediaLibaryItemsModal">
          <div className="mb-[25px] truncate text-center text-(length:--oma-font-size-lg)">{mediaLibraryItem.name}</div>
          <div className="grid grid-flow-col grid-cols-[repeat(2,1fr)] grid-rows-[auto] gap-5 phone:grid-flow-row phone:grid-cols-[auto] phone:grid-rows-[repeat(2,auto)]">
            <ResourcePreviewWithMetadata urlOrFile={mediaLibraryItem.url} size={mediaLibraryItem.size} />
            <MediaLibraryMetadataDisplay mediaLibraryItem={mediaLibraryItem} />
          </div>
          <div className="mt-[25px] truncate text-center">
            <ResourceUrl url={mediaLibraryItem.url} />
          </div>
        </div>
      );
    }

    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.trashPreview) {
      return (
        <div className="MediaLibaryItemsModal">
          <div className="mb-[25px] truncate text-center text-(length:--oma-font-size-lg)">{mediaLibraryItem.name}</div>
          <div className="grid grid-flow-col grid-cols-[repeat(2,1fr)] grid-rows-[auto] gap-5 phone:grid-flow-row phone:grid-cols-[auto] phone:grid-rows-[repeat(2,auto)]">
            <ResourcePreviewWithMetadata urlOrFile={mediaTrashItem.url} size={mediaTrashItem.size} />
            <MediaLibraryMetadataDisplay mediaLibraryItem={mediaLibraryItem} />
          </div>
          <div className="mt-[25px] truncate text-center">
            <ResourceUrl url={mediaTrashItem.url} />
          </div>
        </div>
      );
    }

    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.update) {
      return (
        <div className="MediaLibaryItemsModal">
          <div className="mb-[25px] truncate text-center text-(length:--oma-font-size-lg)">{mediaLibraryItem.name}</div>
          <div className="grid grid-flow-col grid-cols-[repeat(2,1fr)] grid-rows-[auto] gap-5 phone:grid-flow-row phone:grid-cols-[auto] phone:grid-rows-[repeat(2,auto)]">
            <ResourcePreviewWithMetadata urlOrFile={mediaLibraryItem.url} size={mediaLibraryItem.size} />
            <MediaLibraryMetadataForm
              formRef={updateFormRef}
              file={mediaLibraryItem}
              useOptimizeImage={false}
              onFinish={handleFormUpdateFinish}
            />
          </div>
        </div>
      );
    }

    return null;
  };

  const getDialogFooter = () => {
    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.create && isFinishedUploading) {
      return (
        <div className="grid grid-flow-col gap-control [justify-content:end]">
          <Button onClick={onClose}>{t('common:ok')}</Button>
        </div>
      );
    }
    if (
      isVisible
      && (mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.preview || mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.trashPreview)
    ) {
      return (
        <div className="grid grid-flow-col gap-control [justify-content:end]">
          <Button onClick={onClose}>{t('common:ok')}</Button>
        </div>
      );
    }
    if (isVisible && mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.update) {
      return (
        <div className="grid grid-flow-col gap-control [justify-content:end]">
          <Button variant="outline" onClick={onClose}>
            {t('common:cancel')}
          </Button>
          <Button onClick={handleUpdateSaveClick} disabled={isUpdating}>
            {isUpdating ? <IconLoader2 spin aria-label="loading" /> : null}
            {t('common:save')}
          </Button>
        </div>
      );
    }
    return null;
  };

  const isDialogClosable =
    isVisible
    && (mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.preview || mode === MEDIA_LIBRARY_ITEMS_MODAL_MODE.trashPreview);

  return (
    !!isMounted.current && (
      <Modal
        width="80%"
        centered
        forceRender
        open={isOpen}
        className={modalClassName}
        title={getDialogTitle()}
        footer={getDialogFooter()}
        closable={isDialogClosable}
        maskClosable={isDialogClosable}
        onCancel={onClose}
        afterOpenChange={handleAfterOpenChange}
      >
        {getDialogContent()}
      </Modal>
    )
  );
}

MediaLibaryItemsModal.propTypes = {
  mode: PropTypes.oneOf(Object.values(MEDIA_LIBRARY_ITEMS_MODAL_MODE)).isRequired,
  isOpen: PropTypes.bool.isRequired,
  mediaTrashItem: mediaTrashItemWithOptionalOriginalItemShape,
  mediaLibraryItem: mediaLibraryItemShape,
  onClose: PropTypes.func.isRequired,
  onCreated: PropTypes.func,
  onUpdated: PropTypes.func
};

export default MediaLibaryItemsModal;
