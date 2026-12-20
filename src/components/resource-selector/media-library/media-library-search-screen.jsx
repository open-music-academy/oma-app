import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Spin } from '../../spin.tsx';
import { Button } from '../../ui/button.tsx';
import prettyBytes from 'pretty-bytes';
import reactDropzoneNs from 'react-dropzone';
import EmptyState from '../../empty-state.jsx';
import { useUser } from '../../user-context.jsx';
import { usePermission } from '../../../ui/hooks.js';
import UploadButton from '../shared/upload-button.jsx';
import { Trans, useTranslation } from 'react-i18next';
import EditIcon from '../../icons/general/edit-icon.jsx';
import { useService } from '../../container-context.js';
import FilesGridViewer from '../shared/files-grid-viewer.jsx';
import MediaLibraryOptions from './media-library-options.jsx';
import PreviewIcon from '../../icons/general/preview-icon.jsx';
import ClientConfig from '../../../bootstrap/client-config.js';
import ResourceSearchBar from '../shared/resource-search-bar.jsx';
import React, { Fragment, useEffect, useRef, useState } from 'react';
import { useSessionAwareApiClient } from '../../../ui/api-helper.js';
import { CloudUploadIcon, SearchIcon } from '../../icons/icons.tsx';
import SelectedResourceDisplay from '../shared/selected-resource-display.jsx';
import permissions, { hasUserPermission } from '../../../domain/permissions.js';
import MediaLibraryApiClient from '../../../api-clients/media-library-api-client.js';
import { mediaLibraryItemShape, mediaLibraryItemWithRelevanceShape } from '../../../ui/default-prop-types.js';
import {
  MEDIA_SEARCH_RESOURCE_TYPE,
  STORAGE_FILE_UPLOAD_COUNT_LIMIT,
  STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES
} from '../../../domain/constants.js';

const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

const SCREEN = {
  search: 'search',
  searchInvitation: 'search-invitation',
  initialUrlPreview: 'initial-url-preview'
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
}) {
  const user = useUser();
  const dropzoneRef = useRef();
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('mediaLibrarySearchScreen');
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);
  const allowUnlimitedUpload = usePermission(permissions.UPLOAD_WITHOUT_RESTRICTION);

  const [hasSearchedAtLeastOnce, setHasSearchedAtLeastOnce] = useState(false);
  const [initialMediaLibraryItem, setInitialMediaLibraryItem] = useState(null);

  useEffect(() => {
    const shouldReFetchInitialItem = initialUrl && !highlightedFile;

    if (shouldReFetchInitialItem) {
      (async () => {
        const item = await mediaLibraryApiClient.findMediaLibraryItem({ url: initialUrl });
        setInitialMediaLibraryItem(item);
      })();
    }
  }, [initialUrl, mediaLibraryApiClient, highlightedFile]);

  let currentScreen;
  let canSelectUrl;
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

  const handleSearch = newSearchParams => {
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
    dropzoneRef.current.open();
  };

  const handleFilesDrop = fs => {
    if (!fs.length) {
      return;
    }
    const allowedFiles = allowUnlimitedUpload ? fs : fs.slice(0, STORAGE_FILE_UPLOAD_COUNT_LIMIT);
    onFilesDrop(allowedFiles);
  };

  const getFilesViewerClasses = isDragActive =>
    classNames(
      'MediaLibrarySearchScreen-filesViewer',
      { 'is-dropping': isDragActive && !isLoading },
      { 'is-drop-rejected': isDragActive && isLoading }
    );

  const getNoSearchClasses = isDragActive =>
    classNames(
      'MediaLibrarySearchScreen-noSearch',
      { 'is-dropping': isDragActive && !isLoading },
      { 'is-drop-rejected': isDragActive && isLoading }
    );

  const showEmptyState = !initialUrl;

  return (
    <div className={classNames('MediaLibrarySearchScreen', { 'is-hidden': isHidden })}>
      <div className="u-resource-selector-screen">
        <div className="MediaLibrarySearchScreen-searchBar">
          <ResourceSearchBar isLoading={isLoading} initialSearchParams={searchParams} onSearch={handleSearch} />
        </div>
        {currentScreen === SCREEN.search && (
          <div className="MediaLibrarySearchScreen-searchContent u-resource-selector-screen-content">
            <ReactDropzone ref={dropzoneRef} noClick noKeyboard onDrop={handleFilesDrop}>
              {({ getRootProps, getInputProps, isDragActive }) => (
                <div {...getRootProps({ className: getFilesViewerClasses(isDragActive) })}>
                  <input {...getInputProps()} hidden />
                  <div className="MediaLibrarySearchScreen-filesViewerContent">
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
                    <div className={classNames('MediaLibrarySearchScreen-filesViewerOverlay')}>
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
                          icon={<SearchIcon aria-label="search" />}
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
                      icon={<CloudUploadIcon aria-label="cloud-upload" />}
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
              ? 'u-resource-selector-screen-footer'
              : 'u-resource-selector-screen-footer-right-aligned'
          }
        >
          {currentScreen === SCREEN.search && (
            <UploadButton
              uploadLimit={allowUnlimitedUpload ? null : STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES}
              onClick={handleUploadButtonClick}
            />
          )}
          <div className="u-resource-selector-screen-footer-buttons">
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

MediaLibrarySearchScreen.propTypes = {
  files: PropTypes.arrayOf(mediaLibraryItemWithRelevanceShape).isRequired,
  highlightedFile: mediaLibraryItemShape,
  initialUrl: PropTypes.string,
  isHidden: PropTypes.bool.isRequired,
  isLoading: PropTypes.bool.isRequired,
  searchParams: PropTypes.shape({
    searchTerm: PropTypes.string.isRequired,
    searchResourceType: PropTypes.oneOf(Object.values(MEDIA_SEARCH_RESOURCE_TYPE)).isRequired
  }).isRequired,
  onFilesDrop: PropTypes.func.isRequired,
  onFileClick: PropTypes.func.isRequired,
  onCancelClick: PropTypes.func.isRequired,
  onFileDoubleClick: PropTypes.func.isRequired,
  onDeleteFileClick: PropTypes.func.isRequired,
  onEditFileClick: PropTypes.func.isRequired,
  onPreviewFileClick: PropTypes.func.isRequired,
  onSearchParamsChange: PropTypes.func.isRequired,
  onSelectInitialUrlClick: PropTypes.func.isRequired,
  onSelectHighlightedFileClick: PropTypes.func.isRequired
};

export default MediaLibrarySearchScreen;
