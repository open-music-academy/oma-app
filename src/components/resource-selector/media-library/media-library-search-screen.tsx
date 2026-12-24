import { cn } from 'cn';
import { Spin } from '../../spin.tsx';
import { Button } from '../../ui/button.tsx';
import prettyBytes from 'pretty-bytes';
import reactDropzoneNs from 'react-dropzone';
import type { DropzoneRef } from 'react-dropzone';
import type { ComponentType, ReactNode } from 'react';
import type { CommonMediaFile, MediaLibraryItem } from '../shared/types.ts';
import EmptyState from '../../empty-state.tsx';
import { useUser } from '../../user-context.jsx';
import { usePermission } from '../../../ui/hooks.js';
import JsUploadButton from '../shared/upload-button.jsx';
import { Trans, useTranslation } from 'react-i18next';
import EditIcon from '../../icons/general/edit-icon.jsx';
import { useService } from '../../container-context.js';
import FilesGridViewer from '../shared/files-grid-viewer.tsx';
import JsMediaLibraryOptions from './media-library-options.jsx';
import PreviewIcon from '../../icons/general/preview-icon.jsx';
import ClientConfig from '../../../bootstrap/client-config.js';
import JsResourceSearchBar from '../shared/resource-search-bar.jsx';
import React, { Fragment, useEffect, useRef, useState } from 'react';
import { useSessionAwareApiClient } from '../../../ui/api-helper.js';
import { IconCloudUpload, IconSearch } from '../../icons/icons.tsx';
import JsSelectedResourceDisplay from '../shared/selected-resource-display.jsx';
import permissions, { hasUserPermission } from '../../../domain/permissions.js';
import MediaLibraryApiClient from '../../../api-clients/media-library-api-client.js';
import { STORAGE_FILE_UPLOAD_COUNT_LIMIT, STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../../domain/constants.js';
import {
  resourceSelectorContentClassName,
  resourceSelectorFooterButtonsClassName,
  resourceSelectorFooterClassName,
  resourceSelectorFooterRightAlignedClassName,
  resourceSelectorScreenClassName
} from '../../utility-classes.ts';

const ReactDropzone = (reactDropzoneNs.default || reactDropzoneNs) as typeof reactDropzoneNs.default;

const SCREEN = {
  search: 'search',
  searchInvitation: 'search-invitation',
  initialUrlPreview: 'initial-url-preview'
};

type SearchParams = { searchTerm: string; searchResourceType: string };

type FileHandler = (file: CommonMediaFile) => void;

// JavaScript modules whose inferred prop types are too narrow
const UploadButton = JsUploadButton as unknown as ComponentType<{ uploadLimit: number | null; onClick: () => void }>;
const ResourceSearchBar = JsResourceSearchBar as unknown as ComponentType<{
  isLoading: boolean;
  initialSearchParams: SearchParams;
  onSearch: (searchParams: SearchParams) => void;
}>;
const MediaLibraryOptions = JsMediaLibraryOptions as unknown as ComponentType<{
  option1: ReactNode;
  option2: ReactNode;
}>;
const SelectedResourceDisplay = JsSelectedResourceDisplay as unknown as ComponentType<{
  urlOrFile: string;
  actions: ReactNode;
  footer: string;
}>;

type MediaLibrarySearchScreenProps = {
  files: MediaLibraryItem[];
  isHidden: boolean;
  isLoading: boolean;
  initialUrl?: string | null;
  searchParams: SearchParams;
  highlightedFile?: MediaLibraryItem | null;
  onFilesDrop: (files: File[]) => void;
  onFileClick: FileHandler;
  onCancelClick: () => void;
  onFileDoubleClick: FileHandler;
  onDeleteFileClick: FileHandler;
  onEditFileClick: FileHandler;
  onPreviewFileClick: FileHandler;
  onSearchParamsChange: (searchParams: SearchParams) => void;
  onSelectInitialUrlClick: () => void;
  onSelectHighlightedFileClick: () => void;
};

function MediaLibrarySearchScreen({
  files,
  isHidden,
  isLoading,
  initialUrl = null,
  searchParams,
  highlightedFile = null,
  onFilesDrop,
  onFileClick,
  onCancelClick,
  onFileDoubleClick,
  onDeleteFileClick,
  onEditFileClick,
  onPreviewFileClick,
  onSearchParamsChange,
  onSelectInitialUrlClick,
  onSelectHighlightedFileClick
}: MediaLibrarySearchScreenProps) {
  const user = useUser();
  const dropzoneRef = useRef<DropzoneRef>(null);
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('mediaLibrarySearchScreen');
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);
  const allowUnlimitedUpload = usePermission(permissions.UPLOAD_WITHOUT_RESTRICTION);

  const [hasSearchedAtLeastOnce, setHasSearchedAtLeastOnce] = useState(false);
  const [initialMediaLibraryItem, setInitialMediaLibraryItem] = useState<MediaLibraryItem | null>(null);

  useEffect(() => {
    const shouldReFetchInitialItem = initialUrl && !highlightedFile;

    if (shouldReFetchInitialItem) {
      (async () => {
        const item = await mediaLibraryApiClient.findMediaLibraryItem({ url: initialUrl });
        setInitialMediaLibraryItem(item);
      })();
    }
  }, [initialUrl, mediaLibraryApiClient, highlightedFile]);

  let currentScreen: string;
  let canSelectUrl: boolean;
  if (hasSearchedAtLeastOnce) {
    currentScreen = SCREEN.search;
    canSelectUrl = !!highlightedFile;
  } else if (initialUrl) {
    currentScreen = SCREEN.initialUrlPreview;
    canSelectUrl = true;
  } else {
    currentScreen = SCREEN.searchInvitation;
    canSelectUrl = false;
  }

  const handleSearch = (newSearchParams: SearchParams) => {
    setHasSearchedAtLeastOnce(true);
    onSearchParamsChange(newSearchParams);
  };

  const handleSelectClick = () => {
    switch (currentScreen) {
      case SCREEN.search:
        return onSelectHighlightedFileClick();
      case SCREEN.initialUrlPreview:
        return onSelectInitialUrlClick();
      default:
        throw new Error('No file selected');
    }
  };

  const handleUploadButtonClick = () => {
    dropzoneRef.current?.open();
  };

  const handleFilesDrop = (fs: File[]) => {
    if (!fs.length) {
      return;
    }
    const allowedFiles = allowUnlimitedUpload ? fs : fs.slice(0, STORAGE_FILE_UPLOAD_COUNT_LIMIT);
    onFilesDrop(allowedFiles);
  };

  const getFilesViewerClasses = (isDragActive: boolean) => {
    const isDropping = isDragActive && !isLoading;
    const isDropRejected = isDragActive && isLoading;
    return cn(
      'relative overflow-hidden rounded-md border',
      isDropping && 'border-success',
      isDropRejected && 'border-destructive',
      !isDropping && !isDropRejected && 'border-border',
      (isDropping || isDropRejected) && 'bg-background-light',
      isDropping
        && "[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-success)] after:absolute after:inset-0 after:rounded-md after:bg-background-light after:opacity-60 after:content-['']",
      isDropRejected && '[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-error)]'
    );
  };

  const getNoSearchClasses = (isDragActive: boolean) => {
    const isDropping = isDragActive && !isLoading;
    const isDropRejected = isDragActive && isLoading;
    return cn(
      'relative grid h-full overflow-auto rounded-md border bg-background-light',
      isDropping || isDropRejected ? 'border-solid' : 'border-dashed',
      isDropping && 'border-success',
      isDropRejected && 'border-destructive',
      !isDropping && !isDropRejected && 'border-primary',
      isDropping
        && "[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-success)] after:absolute after:inset-0 after:rounded-md after:bg-background-light after:opacity-60 after:content-['']",
      isDropRejected && '[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-error)]'
    );
  };

  const showEmptyState = !initialUrl;

  return (
    <div className={cn('relative h-full w-full', isHidden && 'invisible')}>
      <div className={resourceSelectorScreenClassName}>
        <div>
          <ResourceSearchBar isLoading={isLoading} initialSearchParams={searchParams} onSearch={handleSearch} />
        </div>
        {currentScreen === SCREEN.search && (
          <div className={cn(resourceSelectorContentClassName, 'grid')}>
            <ReactDropzone ref={dropzoneRef} noClick noKeyboard onDrop={handleFilesDrop}>
              {({ getRootProps, getInputProps, isDragActive }) => (
                <div {...getRootProps({ className: getFilesViewerClasses(isDragActive) })}>
                  <input {...getInputProps()} hidden />
                  <div className="h-full overflow-auto">
                    <FilesGridViewer
                      files={files}
                      searchTerm={searchParams.searchTerm}
                      selectedFileUrl={highlightedFile?.portableUrl}
                      canEdit
                      canDelete={hasUserPermission(user, permissions.DELETE_PUBLIC_CONTENT)}
                      onFileClick={onFileClick}
                      onFileDoubleClick={onFileDoubleClick}
                      onDeleteFileClick={onDeleteFileClick}
                      onEditFileClick={onEditFileClick}
                      onPreviewFileClick={onPreviewFileClick}
                    />
                  </div>
                  {!!isLoading && (
                    <div className="absolute inset-0 grid content-center justify-center bg-[color-mix(in_srgb,var(--oma-background-light)_60%,transparent)]">
                      <Spin size="large" />
                    </div>
                  )}
                </div>
              )}
            </ReactDropzone>
          </div>
        )}

        {currentScreen !== SCREEN.search && (
          <ReactDropzone ref={dropzoneRef} noClick noKeyboard onDrop={handleFilesDrop}>
            {({ getRootProps, getInputProps, isDragActive }) => (
              <div {...getRootProps({ className: getNoSearchClasses(isDragActive) })}>
                <MediaLibraryOptions
                  option1={
                    <Fragment>
                      <input {...getInputProps()} hidden />
                      {!!showEmptyState && (
                        <EmptyState
                          compact
                          icon={<IconSearch />}
                          title={t('emptyStateTitle')}
                          subtitle={t('common:mediaLibraryEmptyStateSubtitle')}
                        />
                      )}
                      {!showEmptyState && (
                        <SelectedResourceDisplay
                          urlOrFile={initialUrl}
                          actions={
                            !!initialMediaLibraryItem && (
                              <Fragment>
                                <Button variant="outline" onClick={() => onPreviewFileClick(initialMediaLibraryItem)}>
                                  <PreviewIcon />
                                  {t('common:preview')}
                                </Button>
                                <Button variant="outline" onClick={() => onEditFileClick(initialMediaLibraryItem)}>
                                  <EditIcon />
                                  {t('common:edit')}
                                </Button>
                              </Fragment>
                            )
                          }
                          footer={t('common:useSearchToChangeFile')}
                        />
                      )}
                    </Fragment>
                  }
                  option2={
                    <EmptyState
                      compact
                      icon={<IconCloudUpload />}
                      title={
                        initialUrl
                          ? t('common:mediaUploadAlternativeTitle')
                          : t('common:mediaUploadMultipleEmptyStateTitle')
                      }
                      subtitle={t('common:mediaUploadMultipleEmptyStateSubtitle')}
                      button={{
                        isDefaultType: true,
                        text: t('common:browse'),
                        subtext: (
                          <Fragment>
                            {!!allowUnlimitedUpload && t('common:noUploadLimitInfo')}
                            {!allowUnlimitedUpload
                              && t('common:uploadLimitInfo', {
                                limit: prettyBytes(STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES),
                                maxFiles: STORAGE_FILE_UPLOAD_COUNT_LIMIT
                              })}
                            {!allowUnlimitedUpload && !!clientConfig.adminEmailAddress && (
                              <Fragment>
                                <br />
                                <Trans
                                  t={t}
                                  i18nKey="common:uploadLimitAdminContactInfo"
                                  components={[
                                    <a
                                      key="email-link"
                                      href={`mailto:${encodeURIComponent(clientConfig.adminEmailAddress)}`}
                                    />
                                  ]}
                                />
                              </Fragment>
                            )}
                          </Fragment>
                        ),
                        onClick: handleUploadButtonClick
                      }}
                    />
                  }
                />
              </div>
            )}
          </ReactDropzone>
        )}
        <div
          className={
            currentScreen === SCREEN.search
              ? resourceSelectorFooterClassName
              : resourceSelectorFooterRightAlignedClassName
          }
        >
          {currentScreen === SCREEN.search && (
            <UploadButton
              uploadLimit={allowUnlimitedUpload ? null : STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES}
              onClick={handleUploadButtonClick}
            />
          )}
          <div className={resourceSelectorFooterButtonsClassName}>
            <Button variant="outline" onClick={onCancelClick}>
              {t('common:cancel')}
            </Button>
            <Button variant="outline" onClick={handleSelectClick} disabled={!canSelectUrl}>
              {t('common:select')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MediaLibrarySearchScreen;
