import classNames from 'classnames';
import prettyBytes from 'pretty-bytes';
import { UploadList } from '../../components/upload-list.tsx';
import { Button } from '../../components/ui/button.tsx';
import reactDropzoneNs from 'react-dropzone';
import { useTranslation } from 'react-i18next';
import React, { useMemo, useRef } from 'react';
import uniqueId from '../../utils/unique-id.js';
import Markdown from '../../components/markdown.jsx';
import { IconCloudUpload } from '../../components/icons/icons.tsx';
import EmptyState from '../../components/empty-state.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import { getResourceType } from '../../utils/resource-utils.js';
import { useService } from '../../components/container-context.js';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { RESOURCE_TYPE, STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../domain/constants.js';
import { Form, FormItem } from '../../components/form.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';

const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

export default function FileUploadFieldDisplay({ context, content, input, canModifyInput, onInputChanged }) {
  const dropzoneRef = useRef();
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('fileUploadField');

  const { isPreview } = context;
  const { data, files } = input;
  const { label, maxCount, width, allowDragAndDrop } = content;

  const maximumAddableFiles = Math.max(0, maxCount - files.length);
  const canAcceptFiles = !isPreview && canModifyInput && maximumAddableFiles > 0;

  const uploadListItems = useMemo(
    () =>
      files.map(file => ({
        key: file.key,
        name: file.name,
        url: getAccessibleUrl({ url: file.url, cdnRootUrl: clientConfig.cdnRootUrl }),
        isImage: getResourceType(file.name) === RESOURCE_TYPE.image
      })),
    [files, clientConfig]
  );

  const handleRemove = fileKey => {
    onInputChanged(data, { removeFiles: [fileKey] });
  };

  const handleFileDrop = newFiles => {
    const filesToAdd = newFiles
      .filter((_file, index) => index < maximumAddableFiles)
      .map(file => {
        file.uid = uniqueId.create();
        return [file.uid, file];
      });
    onInputChanged(data, { addFiles: filesToAdd });
  };

  const handleUploadButtonClick = () => {
    dropzoneRef.current.open();
  };

  const getDropzoneClasses = isDragActive =>
    classNames(
      'FileUploadFieldDisplay-dropzone relative rounded-md border bg-background-light',
      allowDragAndDrop ? 'grid' : 'is-hidden hidden',
      allowDragAndDrop && isDragActive ? 'border-solid' : 'border-dashed border-primary',
      allowDragAndDrop
        && isDragActive
        && canAcceptFiles
        && "is-dropping border-success [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-success)] after:absolute after:inset-0 after:rounded-md after:bg-background-light after:opacity-60 after:content-['']",
      allowDragAndDrop
        && isDragActive
        && !canAcceptFiles
        && 'is-drop-rejected border-destructive [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-error)]'
    );

  return (
    <div className={`FileUploadFieldDisplay mx-auto my-0 ${contentWidthClassName(width)}`}>
      <Form layout="vertical">
        <FormItem label={label ? <Markdown inline>{label}</Markdown> : null}>
          {!!canModifyInput && (
            <ReactDropzone ref={dropzoneRef} noClick noKeyboard onDrop={canAcceptFiles ? handleFileDrop : null}>
              {({ getRootProps, getInputProps, isDragActive }) => (
                <div {...getRootProps({ className: getDropzoneClasses(isDragActive) })}>
                  <input {...getInputProps()} hidden />
                  <EmptyState
                    icon={<IconCloudUpload aria-label="cloud-upload" />}
                    title={
                      maxCount === 1
                        ? t('common:mediaUploadEmptyStateTitle')
                        : t('common:mediaUploadMultipleEmptyStateTitle')
                    }
                    subtitle={
                      maxCount === 1
                        ? t('common:mediaUploadEmptyStateSubtitle')
                        : t('common:mediaUploadMultipleEmptyStateSubtitle')
                    }
                    button={{
                      isDefaultType: true,
                      isDisabled: !canAcceptFiles,
                      text: t('common:browse'),
                      subtext: t('common:uploadLimitInfo', {
                        limit: prettyBytes(STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES),
                        maxFiles: maxCount
                      }),
                      onClick: handleUploadButtonClick
                    }}
                  />
                </div>
              )}
            </ReactDropzone>
          )}
          <UploadList items={uploadListItems} disabled={!canModifyInput} onRemove={handleRemove} />
          {!!canModifyInput && !allowDragAndDrop && (
            <div className="FileUploadFieldDisplay-noDragAndDropControls mt-2">
              <Button variant="outline" disabled={!canAcceptFiles} onClick={handleUploadButtonClick}>
                <IconCloudUpload aria-label="cloud-upload" />
                {t('addFile')}
              </Button>
              <div className="FileUploadFieldDisplay-uploadLimitInfo mt-[3px] text-(length:--oma-font-size-sm)">
                {t('common:uploadLimitInfo', {
                  limit: prettyBytes(STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES),
                  maxFiles: maxCount
                })}
              </div>
            </div>
          )}
        </FormItem>
      </Form>
    </div>
  );
}

FileUploadFieldDisplay.propTypes = {
  ...sectionDisplayProps
};
