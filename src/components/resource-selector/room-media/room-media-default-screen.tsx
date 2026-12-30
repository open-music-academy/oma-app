import { Button } from '../../ui/button.tsx';
import React, { useRef } from 'react';
import type { ComponentType, RefObject } from 'react';
import type { CommonMediaFile } from '../shared/types.ts';
import { useTranslation } from 'react-i18next';
import UsedStorage from '../../used-storage.tsx';
import UploadButton from '../shared/upload-button.tsx';
import RoomMediaFilesViewer, { type FilesViewerApi, type FilesViewerDisplay } from './room-media-files-viewer.tsx';
import { useRoomMediaContext } from '../../room-media-context.tsx';
import { STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../../domain/constants.ts';
import { resourceSelectorFooterButtonsClassName, resourceSelectorFooterClassName } from '../../utility-classes.ts';

type FileHandler = (file: CommonMediaFile) => void;

type RoomMediaDefaultScreenProps = {
  files: CommonMediaFile[];
  isLoading: boolean;
  filterText?: string | null;
  highlightedFile?: CommonMediaFile | null;
  filesViewerDisplay: FilesViewerDisplay;
  onSelectHighlightedFileClick: (portableUrl: string) => void;
  onFileClick: FileHandler;
  onFileDoubleClick: FileHandler;
  onCancelClick: () => void;
  onDeleteFileClick: FileHandler;
  onPreviewFileClick: FileHandler;
  onFilterTextChange: (filterText: string) => void;
  onFilesViewerDisplayChange: (display: FilesViewerDisplay) => void;
  onFilesDropped: (files: File[]) => void;
};

function RoomMediaDefaultScreen({
  files,
  isLoading,
  filterText = null,
  highlightedFile = null,
  filesViewerDisplay,
  onSelectHighlightedFileClick,
  onFileClick,
  onFileDoubleClick,
  onCancelClick,
  onDeleteFileClick,
  onPreviewFileClick,
  onFilterTextChange,
  onFilesViewerDisplayChange,
  onFilesDropped
}: RoomMediaDefaultScreenProps) {
  const filesViewerApiRef = useRef<FilesViewerApi>(null);
  const roomMediaContext = useRoomMediaContext();
  const { t } = useTranslation('roomMediaDefaultScreen');

  const handleSelectHighlightedFileClick = () => {
    onSelectHighlightedFileClick((highlightedFile as CommonMediaFile).portableUrl);
  };

  const handleUploadButtonClick = () => {
    filesViewerApiRef.current?.open();
  };

  const renderStorageInfo = () => {
    return roomMediaContext ? (
      <div className="flex flex-wrap">
        <div className="ml-[5px] grow">
          <UsedStorage
            usedBytes={roomMediaContext.singleRoomMediaOverview.usedBytes}
            maxBytes={roomMediaContext.singleRoomMediaOverview.storagePlan?.maxBytes || 0}
            showLabel
          />
        </div>
      </div>
    ) : null;
  };

  return (
    <div className="grid h-full grid-cols-[100%] grid-rows-[1fr_auto_auto]">
      <RoomMediaFilesViewer
        files={files}
        isLoading={isLoading}
        filterText={filterText}
        apiRef={filesViewerApiRef}
        highlightedFile={highlightedFile}
        canDelete={roomMediaContext?.isDeletionEnabled || false}
        filesViewerDisplay={filesViewerDisplay}
        onFileClick={onFileClick}
        onFilesDropped={onFilesDropped}
        onFileDoubleClick={onFileDoubleClick}
        onDeleteFileClick={onDeleteFileClick}
        onPreviewFileClick={onPreviewFileClick}
        onFilterTextChange={onFilterTextChange}
        onFilesViewerDisplayChange={onFilesViewerDisplayChange}
      />
      <div className="mb-5 min-h-[40px]">{renderStorageInfo()}</div>
      <div className={resourceSelectorFooterClassName}>
        <UploadButton uploadLimit={STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES} onClick={handleUploadButtonClick} />
        <div className={resourceSelectorFooterButtonsClassName}>
          <Button variant="outline" onClick={onCancelClick}>
            {t('common:cancel')}
          </Button>
          <Button onClick={handleSelectHighlightedFileClick} disabled={!highlightedFile || isLoading}>
            {t('common:select')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default RoomMediaDefaultScreen;
