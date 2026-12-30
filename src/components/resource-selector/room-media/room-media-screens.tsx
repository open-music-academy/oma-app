import type { CommonMediaFile } from '../shared/types.ts';
import type { QueuedFile } from './room-media-upload-screen.tsx';
import type { FilesViewerDisplay } from './room-media-files-viewer.tsx';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import urlUtils from '../../../utils/url-utils.ts';
import FileEditorScreen from '../shared/file-editor-screen.tsx';
import RoomMediaUploadScreen from './room-media-upload-screen.tsx';
import RoomMediaDefaultScreen from './room-media-default-screen.tsx';
import { FILES_VIEWER_DISPLAY } from '../../../domain/constants.ts';
import RoomApiClient from '../../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../../ui/api-helper.ts';
import ResourcePreviewScreen from '../shared/resource-preview-screen.tsx';
import { confirmMediaFileHardDelete } from '../../confirmation-dialogs.tsx';
import React, { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useRoomMediaContext, useSetRoomMediaContext } from '../../room-media-context.tsx';
import { noop } from '../../../utils/noop.ts';

const SCREEN = {
  default: 'default',
  editor: 'editor',
  upload: 'upload',
  preview: 'preview'
};

type RoomMediaScreensProps = {
  initialUrl?: string | null;
  onCancel?: () => void;
  onSelect?: (url: string) => void;
};

function RoomMediaScreens({ initialUrl = null, onSelect = noop, onCancel = noop }: RoomMediaScreensProps) {
  const { t } = useTranslation('');
  const roomMediaContext = useRoomMediaContext();
  const setRoomMediaContext = useSetRoomMediaContext()!;
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [files, setFiles] = useState<CommonMediaFile[]>([]);
  const [filterText, setFilterText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<QueuedFile[]>([]);
  const [highlightedFile, setHighlightedFile] = useState<CommonMediaFile | null>(null);
  const [screenStack, setScreenStack] = useState<string[]>([SCREEN.default]);
  const [currentEditedFileIndex, setCurrentEditedFileIndex] = useState(-1);
  const [showInitialFileHighlighting, setShowInitialFileHighlighting] = useState(true);
  const [uploadScreenPreviewedFileIndex, setUploadScreenPreviewedFileIndex] = useState(0);
  const [filesViewerDisplay, setFilesViewerDisplay] = useState<FilesViewerDisplay>(FILES_VIEWER_DISPLAY.grid);

  const roomId = roomMediaContext?.singleRoomMediaOverview.roomStorage.roomId || null;

  const screen = screenStack[screenStack.length - 1];
  const pushScreen = (newScreen: string) =>
    setScreenStack(oldVal => (oldVal[oldVal.length - 1] !== newScreen ? [...oldVal, newScreen] : oldVal));
  const popScreen = () => setScreenStack(oldVal => (oldVal.length > 1 ? oldVal.slice(0, -1) : oldVal));

  const displayedFiles = useMemo(() => {
    return files.filter(file => file.name.toLowerCase().includes(filterText.toLowerCase()));
  }, [filterText, files]);

  const fetchStorageContent = useCallback(async () => {
    if (!roomId) {
      return;
    }

    try {
      setIsLoading(true);
      const newSingleRoomMediaOverview = await roomApiClient.getSingleRoomMediaOverview({ roomId });
      setFiles(newSingleRoomMediaOverview.roomStorage.roomMediaItems);
      setRoomMediaContext(oldContext => ({
        ...oldContext!,
        singleRoomMediaOverview: newSingleRoomMediaOverview
      }));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [roomId, setRoomMediaContext, roomApiClient]);

  const handleDefaultScreenFileClick = (newFile: CommonMediaFile) => {
    setShowInitialFileHighlighting(false);
    setHighlightedFile(oldFile => (oldFile?.url === newFile.url ? null : newFile));
  };

  const handleDefaultScreenFileDoubleClick = (newFile: CommonMediaFile) => {
    onSelect(newFile.portableUrl);
  };

  const handleSelectHighlightedFileClick = () => {
    onSelect(highlightedFile!.portableUrl);
  };

  const handleUploadScreenSelectUrl = (portableUrl: string) => {
    onSelect(portableUrl);
  };

  const handleDefaultScreenDeleteFileClick = (file: CommonMediaFile) => {
    confirmMediaFileHardDelete(t, file.name, async () => {
      const { storagePlan, usedBytes, roomStorage } = await roomApiClient.deleteRoomMedia({
        roomId: roomId!,
        roomMediaItemId: file._id
      });
      setFiles(roomStorage.roomMediaItems);
      setRoomMediaContext(oldContext => ({ ...oldContext!, maxBytes: storagePlan.maxBytes, usedBytes }));
    });
  };

  const handleDefaultScreenPreviewFileClick = () => {
    pushScreen(SCREEN.preview);
  };

  const handleScreenBackClick = () => {
    popScreen();
  };

  const handleDefaultScreenFilesViewerDisplayChange = (value: FilesViewerDisplay) => {
    setFilesViewerDisplay(value);
  };

  const handleUploadScreenBackClick = async () => {
    popScreen();
    setFilterText('');
    setUploadQueue([]);
    setCurrentEditedFileIndex(-1);
    setUploadScreenPreviewedFileIndex(0);
    await fetchStorageContent();
  };

  const handleDefaultScreenFilesDropped = (fs: File[]) => {
    setUploadQueue(fs.map(f => ({ file: f, isPristine: true })));
  };

  const handleDefaultScreenFilterTextChange = (value: string) => {
    setFilterText(value);
  };

  const handleUploadScreenFileClick = (fileIndex: number) => {
    setUploadScreenPreviewedFileIndex(fileIndex);
  };

  const handleUpoadScreenEditFileClick = (fileIndex: number) => {
    setCurrentEditedFileIndex(fileIndex);
    pushScreen(SCREEN.editor);
  };

  const handleFileEditorScreenApplyClick = (newFile: File) => {
    setUploadQueue(queue =>
      queue.map((item, index) => (index !== currentEditedFileIndex ? item : { file: newFile, isPristine: false }))
    );
    popScreen();
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: ESLint's exhaustive-deps counts functions without captured values as stable; Biome does not
  useEffect(() => {
    if (uploadQueue.length) {
      pushScreen(SCREEN.upload);
    }
  }, [uploadQueue]);

  useEffect(() => {
    if (!highlightedFile || screen !== SCREEN.default) {
      return;
    }

    const previouslyHighlightedFileStillExists = displayedFiles.some(
      file => file.portableUrl === highlightedFile.portableUrl
    );
    if (!previouslyHighlightedFileStillExists) {
      setHighlightedFile(null);
    }
  }, [screen, highlightedFile, displayedFiles]);

  useEffect(() => {
    if (!displayedFiles.length || !showInitialFileHighlighting) {
      return;
    }

    const initialResourceName = urlUtils.getFileName(initialUrl);

    if (initialResourceName) {
      const preSelectedFile = displayedFiles.find(file => file.name === initialResourceName);
      setHighlightedFile(preSelectedFile ?? null);
    }
  }, [initialUrl, showInitialFileHighlighting, displayedFiles]);

  useEffect(() => {
    fetchStorageContent();
  }, [fetchStorageContent]);

  if (!roomMediaContext) {
    return null;
  }

  return (
    <Fragment>
      {screen === SCREEN.default && (
        <RoomMediaDefaultScreen
          files={displayedFiles}
          isLoading={isLoading}
          filterText={filterText}
          highlightedFile={highlightedFile}
          filesViewerDisplay={filesViewerDisplay}
          onSelectHighlightedFileClick={handleSelectHighlightedFileClick}
          onFileClick={handleDefaultScreenFileClick}
          onCancelClick={onCancel}
          onDeleteFileClick={handleDefaultScreenDeleteFileClick}
          onPreviewFileClick={handleDefaultScreenPreviewFileClick}
          onFilterTextChange={handleDefaultScreenFilterTextChange}
          onFilesViewerDisplayChange={handleDefaultScreenFilesViewerDisplayChange}
          onFilesDropped={handleDefaultScreenFilesDropped}
          onFileDoubleClick={handleDefaultScreenFileDoubleClick}
        />
      )}

      {screen === SCREEN.preview && (
        <ResourcePreviewScreen
          file={highlightedFile!}
          onCancelClick={onCancel}
          onBackClick={handleScreenBackClick}
          onSelectClick={handleSelectHighlightedFileClick}
        />
      )}

      {screen === SCREEN.upload && (
        <RoomMediaUploadScreen
          uploadQueue={uploadQueue}
          previewedFileIndex={uploadScreenPreviewedFileIndex}
          onCancelClick={onCancel}
          onFileClick={handleUploadScreenFileClick}
          onEditFileClick={handleUpoadScreenEditFileClick}
          onBackClick={handleUploadScreenBackClick}
          onSelectUrl={handleUploadScreenSelectUrl}
        />
      )}

      {screen === SCREEN.editor && (
        <FileEditorScreen
          file={uploadQueue[currentEditedFileIndex].file}
          onCancelClick={onCancel}
          onBackClick={handleScreenBackClick}
          onApplyClick={handleFileEditorScreenApplyClick}
        />
      )}
    </Fragment>
  );
}

export default RoomMediaScreens;
