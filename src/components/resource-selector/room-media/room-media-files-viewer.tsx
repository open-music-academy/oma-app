import type { ChangeEvent, ReactNode, RefObject } from 'react';
import type { DropzoneRef } from 'react-dropzone';
import type { ValueOf } from '../../../domain/constants.ts';
import type { CommonMediaFile } from '../shared/types.ts';
import classNames from 'classnames';
import React, { useRef } from 'react';
import { Radio, type RadioChangeEvent } from '../../radio.tsx';
import { Spin } from '../../spin.tsx';
import { Tooltip } from '../../tooltip.tsx';
import reactDropzoneNs from 'react-dropzone';
import EmptyState from '../../empty-state.tsx';
import { useTranslation } from 'react-i18next';
import FilterInput from '../../filter-input.tsx';
import FilterIcon from '../../icons/general/filter-icon.tsx';
import FilesGridViewer from '../shared/files-grid-viewer.tsx';
import FilesListViewer from '../shared/files-list-viewer.tsx';
import { FILES_VIEWER_DISPLAY } from '../../../domain/constants.ts';
import { IconCloudUpload, IconTable, IconList } from '../../icons/icons.tsx';
import { noop } from '../../../utils/noop.ts';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;
const ReactDropzone = reactDropzoneNs.default || reactDropzoneNs;

export type FilesViewerDisplay = ValueOf<typeof FILES_VIEWER_DISPLAY>;

export type FilesViewerApi = { open: () => void };

type FileHandler = (file: CommonMediaFile) => void;

type RoomMediaFilesViewerProps = {
  files: CommonMediaFile[];
  apiRef?: RefObject<FilesViewerApi | null> | null;
  isLoading: boolean;
  canDelete: boolean;
  filterText?: string | null;
  customFilter?: ReactNode | null;
  highlightedFile?: CommonMediaFile | null;
  filesViewerDisplay: FilesViewerDisplay;
  onFileClick: FileHandler;
  onFilesDropped: (files: File[]) => void;
  onFileDoubleClick: FileHandler;
  onDeleteFileClick: FileHandler;
  onPreviewFileClick: FileHandler;
  onFilterTextChange?: (filterText: string) => void;
  onFilesViewerDisplayChange: (display: FilesViewerDisplay) => void;
};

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
}: RoomMediaFilesViewerProps) {
  const dropzoneRef = useRef<DropzoneRef>(null);
  const { t } = useTranslation('roomMediaFilesViewer');

  if (apiRef) {
    apiRef.current = {
      open() {
        dropzoneRef.current!.open();
      }
    };
  }

  const handleFilterTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    onFilterTextChange(value);
  };

  const handleFilesViewerDisplayChange = (event: RadioChangeEvent) => {
    const { value } = event.target;
    onFilesViewerDisplayChange(value as FilesViewerDisplay);
  };

  const getFilesViewerClasses = (isDragActive: boolean) => {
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
          {customFilter || <FilterInput value={filterText!} onChange={handleFilterTextChange} />}
        </div>
        <div className="mt-control w-auto max-w-[500px]">
          <RadioGroup value={filesViewerDisplay} onChange={handleFilesViewerDisplayChange}>
            <Tooltip title={t('filesView_list')}>
              <RadioButton aria-label="List" value={FILES_VIEWER_DISPLAY.list}>
                <IconList />
              </RadioButton>
            </Tooltip>
            <Tooltip title={t('filesView_grid')}>
              <RadioButton aria-label="Grid" value={FILES_VIEWER_DISPLAY.grid}>
                <IconTable />
              </RadioButton>
            </Tooltip>
          </RadioGroup>
        </div>
      </div>
      <ReactDropzone noClick noKeyboard ref={dropzoneRef} onDrop={!isLoading ? onFilesDropped : undefined}>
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
                  icon={filterText ? <FilterIcon /> : <IconCloudUpload />}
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

export default RoomMediaFilesViewer;
