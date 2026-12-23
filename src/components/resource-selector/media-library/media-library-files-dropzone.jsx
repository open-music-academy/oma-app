import { Button } from '../../ui/button.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import prettyBytes from 'pretty-bytes';
import React, { Fragment } from 'react';
import reactDropzoneNs from 'react-dropzone';
import EmptyState from '../../empty-state.jsx';
import { Trans, useTranslation } from 'react-i18next';
import { useService } from '../../container-context.js';
import { IconCloudUpload } from '../../icons/icons.tsx';
import DeleteIcon from '../../icons/general/delete-icon.jsx';
import { FILE_UPLOAD_STATUS } from '../shared/constants.js';
import ClientConfig from '../../../bootstrap/client-config.js';
import FilesUploadViewer from '../shared/files-upload-viewer.jsx';
import { noop } from '../../../utils/noop.ts';

const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

function MediaLibraryFilesDropzone({
  dropzoneRef,
  uploadItems,
  readOnly = false,
  uploadLimit = null,
  previewedItemIndex = -1,
  onPreviewItemClick = noop,
  onFilesDrop,
  onEditImageClick,
  onClear = noop
}) {
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('mediaLibraryFilesDropzone');

  const handleUploadButtonClick = () => {
    if (!readOnly) {
      dropzoneRef.current.open();
    }
  };

  const handleUploadViewerItemClick = itemIndex => {
    onPreviewItemClick(itemIndex);
  };

  const handleUploadViewerEditItemClick = itemIndex => {
    onEditImageClick(itemIndex);
  };

  const handleFilesDrop = fs => {
    if (!fs.length) {
      return;
    }
    const allowedFiles = !uploadLimit?.fileCount ? fs : fs.slice(0, uploadLimit.fileCount);
    onFilesDrop(allowedFiles);
  };

  const getPreviewAreaClasses = isDragActive => {
    const hasError = uploadItems.some(item => item.errorMessage);
    const isDropping = !readOnly && isDragActive;
    const isDropRejected = readOnly && isDragActive;
    return classNames(
      'MediaLibraryFilesDropzone relative grid rounded-md border bg-background-light',
      isDropping || isDropRejected ? 'border-solid' : 'border-dashed',
      isDropping && 'border-success',
      !isDropping && (isDropRejected || hasError) && 'border-destructive',
      !isDropping && !isDropRejected && !hasError && 'border-primary',
      isDropping
        && "[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-success)] after:absolute after:inset-0 after:rounded-md after:bg-background-light after:opacity-60 after:content-['']",
      isDropRejected && '[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-error)]'
    );
  };

  return (
    <ReactDropzone ref={dropzoneRef} onDrop={handleFilesDrop} noKeyboard noClick>
      {({ getRootProps, getInputProps, isDragActive }) => (
        <div {...getRootProps({ className: getPreviewAreaClasses(isDragActive) })}>
          <div className="grid content-around p-content">
            <input {...getInputProps()} hidden />
            {!!uploadItems.length && (
              <div>
                <div className="mb-[15px] text-center">
                  {t('common:mediaFilesSelectedForUpload', { fileCount: uploadItems.length })}
                </div>
                <FilesUploadViewer
                  compact
                  items={uploadItems}
                  canEdit={!readOnly}
                  showInvalidItems
                  previewedItemIndex={previewedItemIndex}
                  onEditItemClick={handleUploadViewerEditItemClick}
                  onItemClick={handleUploadViewerItemClick}
                />
                <div className="mt-[15px] flex justify-center">
                  <Button variant="outline" disabled={readOnly} onClick={onClear}>
                    <DeleteIcon />
                    {t('clearDropzone', { count: uploadItems.count })}
                  </Button>
                </div>
              </div>
            )}
            {!uploadItems.length && (
              <EmptyState
                icon={<IconCloudUpload aria-label="cloud-upload" />}
                title={
                  uploadItems.length
                    ? t('common:mediaUploadAlternativeTitle')
                    : t('common:mediaUploadMultipleEmptyStateTitle')
                }
                subtitle={t('common:mediaUploadMultipleEmptyStateSubtitle')}
                button={{
                  isDefaultType: true,
                  text: t('common:browse'),
                  subtext: (
                    <Fragment>
                      {!uploadLimit && t('common:noUploadLimitInfo')}
                      {!!uploadLimit
                        && t('common:uploadLimitInfo', {
                          limit: prettyBytes(uploadLimit.sizeInBytes),
                          maxFiles: uploadLimit.fileCount
                        })}
                      {!!uploadLimit && !!clientConfig.adminEmailAddress && (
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
            )}
          </div>
        </div>
      )}
    </ReactDropzone>
  );
}

MediaLibraryFilesDropzone.propTypes = {
  dropzoneRef: PropTypes.shape({
    current: PropTypes.object
  }).isRequired,
  uploadItems: PropTypes.arrayOf(
    PropTypes.shape({
      file: PropTypes.object.isRequired,
      isEditable: PropTypes.bool.isRequired,
      status: PropTypes.oneOf(Object.values(FILE_UPLOAD_STATUS)),
      errorMessage: PropTypes.string
    })
  ).isRequired,
  readOnly: PropTypes.bool,
  previewedItemIndex: PropTypes.number,
  uploadLimit: PropTypes.shape({
    sizeInBytes: PropTypes.number,
    fileCount: PropTypes.number
  }),
  onPreviewItemClick: PropTypes.func,
  onFilesDrop: PropTypes.func.isRequired,
  onEditImageClick: PropTypes.func.isRequired,
  onClear: PropTypes.func
};

export default MediaLibraryFilesDropzone;
