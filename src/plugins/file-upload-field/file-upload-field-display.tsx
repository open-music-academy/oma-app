import classNames from 'classnames';
import prettyBytes from 'pretty-bytes';
import { UploadList } from '../../components/upload-list.tsx';
import { Button } from '../../components/ui/button.tsx';
import reactDropzoneNs from 'react-dropzone';
import { useTranslation } from 'react-i18next';
import React, { useMemo, useRef } from 'react';
import uniqueId from '../../utils/unique-id.ts';
import Markdown from '../../components/markdown.tsx';
import { IconCloudUpload } from '../../components/icons/icons.tsx';
import EmptyState from '../../components/empty-state.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { getResourceType } from '../../utils/resource-utils.ts';
import { useService } from '../../components/container-context.js';
import { RESOURCE_TYPE, STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../domain/constants.ts';
import { Form, FormItem } from '../../components/form.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { FileUploadFieldContent } from './file-upload-field-info.tsx';
import type { DropzoneRef } from 'react-dropzone';

const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

export default function FileUploadFieldDisplay({
  context,
  content,
  input,
  canModifyInput,
  onInputChanged
}: SectionDisplayProps<FileUploadFieldContent>) {
  const dropzoneRef = useRef<DropzoneRef>(null);
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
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

  const handleRemove = (fileKey: string) => {
    onInputChanged(data, { removeFiles: [fileKey] });
  };

  const handleFileDrop = (newFiles: File[]) => {
    const filesToAdd = newFiles
      .filter((_file, index) => index < maximumAddableFiles)
      .map((file): [string, File] => {
        const uid = uniqueId.create();
        return [uid, Object.assign(file, { uid })];
      });
    onInputChanged(data, { addFiles: filesToAdd });
  };

  const handleUploadButtonClick = () => {
    dropzoneRef.current?.open();
  };

  const getDropzoneClasses = (isDragActive: boolean) =>
    classNames(
      'relative rounded-md border bg-background-light',
      allowDragAndDrop ? 'grid' : 'hidden',
      allowDragAndDrop && isDragActive ? 'border-solid' : 'border-dashed border-primary',
      allowDragAndDrop
        && isDragActive
        && canAcceptFiles
        && "border-success [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-success)] after:absolute after:inset-0 after:rounded-md after:bg-background-light after:opacity-60 after:content-['']",
      allowDragAndDrop
        && isDragActive
        && !canAcceptFiles
        && 'border-destructive [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-error)]'
    );

  return (
    <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
      <Form layout="vertical">
        <FormItem label={label ? <Markdown inline>{label}</Markdown> : null}>
          {!!canModifyInput && (
            <ReactDropzone ref={dropzoneRef} noClick noKeyboard onDrop={canAcceptFiles ? handleFileDrop : undefined}>
              {({ getRootProps, getInputProps, isDragActive }) => (
                <div {...getRootProps({ className: getDropzoneClasses(isDragActive) })}>
                  <input {...getInputProps()} hidden />
                  <EmptyState
                    icon={<IconCloudUpload />}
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
            <div className="mt-2">
              <Button variant="outline" disabled={!canAcceptFiles} onClick={handleUploadButtonClick}>
                <IconCloudUpload />
                {t('addFile')}
              </Button>
              <div className="mt-[3px] text-(length:--oma-font-size-sm)">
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
