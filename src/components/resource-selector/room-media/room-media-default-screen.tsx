import { Button } from '../../ui/button.tsx';
import React, { useRef } from 'react';
import type { ComponentType, RefObject } from 'react';
import type { CommonMediaFile } from '../shared/types.ts';
import { useTranslation } from 'react-i18next';
import UsedStorage from '../../used-storage.jsx';
import JsUploadButton from '../shared/upload-button.jsx';
import JsRoomMediaFilesViewer from './room-media-files-viewer.jsx';
import { useRoomMediaContext } from '../../room-media-context.jsx';
import { STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../../domain/constants.js';
import { resourceSelectorFooterButtonsClassName, resourceSelectorFooterClassName } from '../../utility-classes.ts';

type FilesViewerApi = { open: () => void };

type FileHandler = (file: CommonMediaFile) => void;

// JavaScript modules whose inferred prop types are too narrow
const UploadButton = JsUploadButton as unknown as ComponentType<{ uploadLimit: number; onClick: () => void }>;
const RoomMediaFilesViewer = JsRoomMediaFilesViewer as unknown as ComponentType<{
  files: CommonMediaFile[];
  isLoading: boolean;
  filterText: string | null;
  apiRef: RefObject<FilesViewerApi | undefined>;
  highlightedFile: CommonMediaFile | null;
  canDelete: boolean;
  filesViewerDisplay: string;
  onFileClick: FileHandler;
  onFilesDropped: (files: File[]) => void;
  onFileDoubleClick: FileHandler;
  onDeleteFileClick: FileHandler;
  onPreviewFileClick: FileHandler;
  onFilterTextChange: (filterText: string) => void;
  onFilesViewerDisplayChange: (display: string) => void;
}>;

type RoomMediaDefaultScreenProps = {
  files: CommonMediaFile[];
  isLoading: boolean;
  filterText?: string | null;
  highlightedFile?: CommonMediaFile | null;
  filesViewerDisplay: string;
  onSelectHighlightedFileClick: (portableUrl: string) => void;
  onFileClick: FileHandler;
  onFileDoubleClick: FileHandler;
  onCancelClick: () => void;
  onDeleteFileClick: FileHandler;
  onPreviewFileClick: FileHandler;
  onFilterTextChange: (filterText: string) => void;
  onFilesViewerDisplayChange: (display: string) => void;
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
  const filesViewerApiRef = useRef<FilesViewerApi>(undefined);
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
