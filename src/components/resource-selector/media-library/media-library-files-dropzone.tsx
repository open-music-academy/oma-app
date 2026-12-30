import type { RefObject } from 'react';
import type { DropzoneRef } from 'react-dropzone';
import type { UploadItem } from '../shared/files-upload-viewer.tsx';
import { Button } from '../../ui/button.tsx';
import classNames from 'classnames';
import prettyBytes from 'pretty-bytes';
import React, { Fragment } from 'react';
import reactDropzoneNs from 'react-dropzone';
import EmptyState from '../../empty-state.tsx';
import { Trans, useTranslation } from 'react-i18next';
import { useService } from '../../container-context.ts';
import { IconCloudUpload } from '../../icons/icons.tsx';
import DeleteIcon from '../../icons/general/delete-icon.tsx';
import ClientConfig from '../../../bootstrap/client-config.ts';
import FilesUploadViewer from '../shared/files-upload-viewer.tsx';
import { noop } from '../../../utils/noop.ts';

const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

type MediaLibraryFilesDropzoneProps = {
  dropzoneRef: RefObject<DropzoneRef | null>;
  uploadItems: UploadItem[];
  readOnly?: boolean;
  previewedItemIndex?: number;
  uploadLimit?: { sizeInBytes: number; fileCount: number } | null;
  onPreviewItemClick?: (itemIndex: number) => void;
  onFilesDrop: (files: File[]) => void;
  onEditImageClick: (itemIndex: number) => void;
  onClear?: () => void;
};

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
}: MediaLibraryFilesDropzoneProps) {
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('mediaLibraryFilesDropzone');

  const handleUploadButtonClick = () => {
    if (!readOnly) {
      dropzoneRef.current!.open();
    }
  };

  const handleUploadViewerItemClick = (itemIndex: number) => {
    onPreviewItemClick(itemIndex);
  };

  const handleUploadViewerEditItemClick = (itemIndex: number) => {
    onEditImageClick(itemIndex);
  };

  const handleFilesDrop = (fs: File[]) => {
    if (!fs.length) {
      return;
    }
    const allowedFiles = !uploadLimit?.fileCount ? fs : fs.slice(0, uploadLimit.fileCount);
    onFilesDrop(allowedFiles);
  };

  const getPreviewAreaClasses = (isDragActive: boolean) => {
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
                    {/* A known bug, kept as it was: arrays have no `count` */}
                    {t('clearDropzone', { count: (uploadItems as unknown as { count: number }).count })}
                  </Button>
                </div>
              </div>
            )}
            {!uploadItems.length && (
              <EmptyState
                icon={<IconCloudUpload />}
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

export default MediaLibraryFilesDropzone;
