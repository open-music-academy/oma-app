import PropTypes from 'prop-types';
import classNames from 'classnames';
import React, { useRef } from 'react';
import { Radio } from '../../radio.tsx';
import { Spin } from '../../spin.tsx';
import { Tooltip } from '../../tooltip.tsx';
import reactDropzoneNs from 'react-dropzone';
import EmptyState from '../../empty-state.jsx';
import { useTranslation } from 'react-i18next';
import FilterInput from '../../filter-input.jsx';
import FilterIcon from '../../icons/general/filter-icon.jsx';
import FilesGridViewer from '../shared/files-grid-viewer.jsx';
import FilesListViewer from '../shared/files-list-viewer.jsx';
import { FILES_VIEWER_DISPLAY } from '../../../domain/constants.js';
import { roomMediaItemShape } from '../../../ui/default-prop-types.js';
import { CloudUploadIcon, TableIcon, ListIcon } from '../../icons/icons.tsx';
import { noop } from '../../../utils/noop.ts';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;
const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

function RoomMediaFilesViewer({
  files,
  apiRef = null,
  isLoading,
  canDelete,
  filterText = null,
  customFilter = null,
  highlightedFile = null,
  filesViewerDisplay,
  onFileClick,
  onFilesDropped,
  onFileDoubleClick,
  onDeleteFileClick,
  onPreviewFileClick,
  onFilterTextChange = noop,
  onFilesViewerDisplayChange
}) {
  const dropzoneRef = useRef(null);
  const { t } = useTranslation('roomMediaFilesViewer');

  if (apiRef) {
    apiRef.current = {
      open() {
        dropzoneRef.current.open();
      }
    };
  }

  const handleFilterTextChange = event => {
    const { value } = event.target;
    onFilterTextChange(value);
  };

  const handleFilesViewerDisplayChange = event => {
    const { value } = event.target;
    onFilesViewerDisplayChange(value);
  };

  const getFilesViewerClasses = isDragActive => {
    const isDropping = isDragActive && !isLoading;
    const isDropRejected = isDragActive && isLoading;
    return classNames(
      'relative mx-0 my-5 overflow-hidden rounded-md border',
      isDropping && 'border-success',
      isDropRejected && 'border-destructive',
      !isDropping && !isDropRejected && 'border-border',
      (isDropping || isDropRejected) && 'bg-background-light',
      isDropping
        && "[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-success)] after:absolute after:inset-0 after:rounded-md after:bg-background-light after:opacity-60 after:content-['']",
      isDropRejected && '[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-error)]'
    );
  };

  const getFilesViewerContentClasses = () =>
    classNames('h-full', filesViewerDisplay === FILES_VIEWER_DISPLAY.grid && 'overflow-auto');

  const FilesViewer = filesViewerDisplay === FILES_VIEWER_DISPLAY.grid ? FilesGridViewer : FilesListViewer;

  const showEmptyState = !files.length;

  return (
    <div className="RoomMediaFilesViewer grid h-full grid-cols-[100%] grid-rows-[auto_1fr] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between">
        <div className="mt-control w-full max-w-[500px]">
          {customFilter || <FilterInput value={filterText} onChange={handleFilterTextChange} />}
        </div>
        <div className="mt-control w-auto max-w-[500px]">
          <RadioGroup value={filesViewerDisplay} onChange={handleFilesViewerDisplayChange}>
            <Tooltip title={t('filesView_list')}>
              <RadioButton value={FILES_VIEWER_DISPLAY.list}>
                <ListIcon aria-label="unordered-list" />
              </RadioButton>
            </Tooltip>
            <Tooltip title={t('filesView_grid')}>
              <RadioButton value={FILES_VIEWER_DISPLAY.grid}>
                <TableIcon aria-label="table" />
              </RadioButton>
            </Tooltip>
          </RadioGroup>
        </div>
      </div>
      <ReactDropzone noClick noKeyboard ref={dropzoneRef} onDrop={!isLoading ? onFilesDropped : null}>
        {({ getRootProps, getInputProps, isDragActive }) => (
          <div {...getRootProps({ className: getFilesViewerClasses(isDragActive) })}>
            <input {...getInputProps()} hidden />
            {!!isLoading && (
              <div className="h-full">
                <div className="absolute inset-0 grid content-center justify-center bg-[color-mix(in_srgb,var(--oma-background-light)_60%,transparent)]">
                  <Spin size="large" />
                </div>
              </div>
            )}
            {!isLoading && !!showEmptyState && (
              <div className="flex h-full flex-col items-center justify-center">
                <EmptyState
                  icon={filterText ? <FilterIcon /> : <CloudUploadIcon aria-label="cloud-upload" />}
                  title={filterText ? t('common:filterResultEmptyStateTitle') : t('emptyStateTitle')}
                  subtitle={filterText ? t('common:searchOrFilterResultEmptyStateSubtitle') : t('emptyStateSubtitle')}
                />
              </div>
            )}
            {!isLoading && !showEmptyState && (
              <div className={getFilesViewerContentClasses()}>
                <FilesViewer
                  files={files}
                  searchTerm={filterText}
                  selectedFileUrl={highlightedFile?.portableUrl || null}
                  canDelete={canDelete}
                  onFileClick={onFileClick}
                  onFileDoubleClick={onFileDoubleClick}
                  onDeleteFileClick={onDeleteFileClick}
                  onPreviewFileClick={onPreviewFileClick}
                />
              </div>
            )}
          </div>
        )}
      </ReactDropzone>
    </div>
  );
}

RoomMediaFilesViewer.propTypes = {
  files: PropTypes.arrayOf(roomMediaItemShape).isRequired,
  apiRef: PropTypes.shape({ current: PropTypes.object }),
  isLoading: PropTypes.bool.isRequired,
  canDelete: PropTypes.bool.isRequired,
  filterText: PropTypes.string,
  customFilter: PropTypes.node,
  highlightedFile: roomMediaItemShape,
  filesViewerDisplay: PropTypes.string.isRequired,
  onFileClick: PropTypes.func.isRequired,
  onFilesDropped: PropTypes.func.isRequired,
  onFileDoubleClick: PropTypes.func.isRequired,
  onDeleteFileClick: PropTypes.func.isRequired,
  onPreviewFileClick: PropTypes.func.isRequired,
  onFilterTextChange: PropTypes.func,
  onFilesViewerDisplayChange: PropTypes.func.isRequired
};

export default RoomMediaFilesViewer;
