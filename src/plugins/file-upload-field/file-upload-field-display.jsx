import classNames from 'classnames';
import prettyBytes from 'pretty-bytes';
import { Upload } from 'antd';
import { Button } from '../../components/ui/button.tsx';
import reactDropzoneNs from 'react-dropzone';
import { useTranslation } from 'react-i18next';
import React, { useMemo, useRef } from 'react';
import uniqueId from '../../utils/unique-id.js';
import Markdown from '../../components/markdown.jsx';
import { CloudUploadIcon } from '../../components/icons/icons.tsx';
import EmptyState from '../../components/empty-state.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import { getResourceType } from '../../utils/resource-utils.js';
import { useService } from '../../components/container-context.js';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { RESOURCE_TYPE, STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../domain/constants.js';
import { Form, FormItem } from '../../components/form.tsx';

const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

const isImageUrl = file => getResourceType(file.name) === RESOURCE_TYPE.image;

export default function FileUploadFieldDisplay({ context, content, input, canModifyInput, onInputChanged }) {
  const dropzoneRef = useRef();
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('fileUploadField');

  const { isPreview } = context;
  const { data, files } = input;
  const { label, maxCount, width, allowDragAndDrop } = content;

  const maximumAddableFiles = Math.max(0, maxCount - files.length);
  const canAcceptFiles = !isPreview && canModifyInput && maximumAddableFiles > 0;

  const fileList = useMemo(
    () =>
      files.map(file => ({
        uid: file.key,
        name: file.name,
        status: 'done',
        url: getAccessibleUrl({ url: file.url, cdnRootUrl: clientConfig.cdnRootUrl })
      })),
    [files, clientConfig]
  );

  const handleChange = ({ file }) => {
    if (file.status === 'removed') {
      onInputChanged(data, { removeFiles: [file.uid] });
    }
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
      'FileUploadFieldDisplay-dropzone',
      { 'is-hidden': !allowDragAndDrop },
      { 'is-dropping': allowDragAndDrop && isDragActive && canAcceptFiles },
      { 'is-drop-rejected': allowDragAndDrop && isDragActive && !canAcceptFiles }
    );

  return (
    <div className={`FileUploadFieldDisplay u-horizontally-centered u-width-${width}`}>
      <Form layout="vertical">
        <FormItem label={label ? <Markdown inline>{label}</Markdown> : null}>
          {!!canModifyInput && (
            <ReactDropzone ref={dropzoneRef} noClick noKeyboard onDrop={canAcceptFiles ? handleFileDrop : null}>
              {({ getRootProps, getInputProps, isDragActive }) => (
                <div {...getRootProps({ className: getDropzoneClasses(isDragActive) })}>
                  <input {...getInputProps()} hidden />
                  <EmptyState
                    icon={<CloudUploadIcon aria-label="cloud-upload" />}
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
          <Upload
            multiple
            listType="picture"
            maxCount={maxCount}
            fileList={fileList}
            onChange={handleChange}
            isImageUrl={isImageUrl}
            disabled={!canModifyInput}
          />
          {!!canModifyInput && !allowDragAndDrop && (
            <div className="FileUploadFieldDisplay-noDragAndDropControls">
              <Button variant="outline" disabled={!canAcceptFiles} onClick={handleUploadButtonClick}>
                <CloudUploadIcon aria-label="cloud-upload" />
                {t('addFile')}
              </Button>
              <div className="FileUploadFieldDisplay-uploadLimitInfo">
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
