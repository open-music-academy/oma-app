import type { CommonMediaFile } from '../resource-selector/shared/types.ts';
import type { AllRoomMediaOverview } from '../../ui/client-types.ts';
import { firstBy as by } from 'thenby';
import Spinner from '../spinner.tsx';
import prettyBytes from 'pretty-bytes';
import { Select } from '../select.tsx';
import { Tooltip } from '../tooltip.tsx';
import EmptyState from '../empty-state.tsx';
import Logger from '../../common/logger.ts';
import UsedStorage from '../used-storage.tsx';
import { IconTextCaption } from '../icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import PrivateIcon from '../icons/general/private-icon.tsx';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { RoomMediaContextProvider } from '../room-media-context.tsx';
import { confirmMediaFileHardDelete } from '../confirmation-dialogs.tsx';
import UploadButton from '../resource-selector/shared/upload-button.tsx';
import React, { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import RoomMediaUploadModal from '../resource-selector/room-media/room-media-upload-modal.tsx';
import RoomMediaFilesViewer, {
  type FilesViewerApi,
  type FilesViewerDisplay
} from '../resource-selector/room-media/room-media-files-viewer.tsx';
import RoomMediaPreviewModal from '../resource-selector/room-media/room-media-preview-modal.tsx';
import { FILES_VIEWER_DISPLAY, STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../../domain/constants.ts';
import { noop } from '../../utils/noop.ts';

const logger = new Logger(import.meta.url);

const createUploadModalProps = ({ isOpen = false, files = [] }: { isOpen?: boolean; files?: File[] }) => ({
  isOpen,
  files
});
const createPreviewModalProps = ({
  isOpen = false,
  file = null
}: {
  isOpen?: boolean;
  file?: CommonMediaFile | null;
}) => ({ isOpen, file });

type StorageTabProps = {
  loading?: boolean;
  allRoomMediaOverview?: AllRoomMediaOverview | null;
  onAllRoomMediaOverviewChange?: (allRoomMediaOverview: AllRoomMediaOverview) => void;
};

function StorageTab({
  allRoomMediaOverview = null,
  loading = false,
  onAllRoomMediaOverviewChange = noop
}: StorageTabProps) {
  const { t } = useTranslation('storageTab');

  const { uiLocale } = useLocale();
  const filesViewerApiRef = useRef<FilesViewerApi>(null);
  const [files, setFiles] = useState<CommonMediaFile[]>([]);
  const [roomOptions, setRoomOptions] = useState<{ value: string; label: string }[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [highlightedFile, setHighlightedFile] = useState<CommonMediaFile | null>(null);
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);
  const [uploadModalProps, setUploadModalProps] = useState(createUploadModalProps({}));
  const [previewModalProps, setPreviewModalProps] = useState(createPreviewModalProps({}));
  const [filesViewerDisplay, setFilesViewerDisplay] = useState<FilesViewerDisplay>(FILES_VIEWER_DISPLAY.grid);

  const roomMediaContext = useMemo(() => {
    if (!selectedRoomId || !allRoomMediaOverview) {
      return null;
    }

    const singleRoomMediaOverview = {
      storagePlan: allRoomMediaOverview.storagePlan,
      usedBytes: allRoomMediaOverview.usedBytes || 0,
      roomStorage: allRoomMediaOverview.roomStorageList.find(roomStorage => roomStorage.roomId === selectedRoomId)!
    };

    return {
      singleRoomMediaOverview,
      isDeletionEnabled: true
    };
  }, [selectedRoomId, allRoomMediaOverview]);

  useEffect(() => {
    if (!allRoomMediaOverview) {
      setRoomOptions([]);
      setSelectedRoomId(null);
      return;
    }

    const newRoomOptions = allRoomMediaOverview.roomStorageList
      .map(roomStorage => ({ value: roomStorage.roomId, label: roomStorage.roomName }))
      .sort(by(option => option.label));

    setRoomOptions(newRoomOptions);
    setSelectedRoomId(oldSelectedRoomId => {
      return oldSelectedRoomId && newRoomOptions.some(option => option.value === oldSelectedRoomId)
        ? oldSelectedRoomId
        : newRoomOptions[0]?.value || null;
    });
  }, [allRoomMediaOverview]);

  useEffect(() => {
    const newFiles =
      allRoomMediaOverview?.roomStorageList.find(roomStorage => roomStorage.roomId === selectedRoomId)?.roomMediaItems
      || [];
    setFiles(newFiles);
    setHighlightedFile(oldFile => newFiles.find(file => file.url === oldFile?.url) || null);
  }, [selectedRoomId, allRoomMediaOverview]);

  const handleFileClick = (newFile: CommonMediaFile) => {
    setHighlightedFile(oldFile => (oldFile?.url === newFile.url ? null : newFile));
  };

  const handleFilesDropped = (filesToUpload: File[]) => {
    setUploadModalProps(createUploadModalProps({ files: filesToUpload, isOpen: true }));
  };

  const handleDeleteFileClick = (file: CommonMediaFile) => {
    confirmMediaFileHardDelete(t, file.name, async () => {
      try {
        setIsUpdating(true);
        await roomApiClient.deleteRoomMedia({ roomId: selectedRoomId!, roomMediaItemId: file._id });
        const overview = await roomApiClient.getAllRoomMediaOverview();
        onAllRoomMediaOverviewChange(overview);
      } catch (error) {
        handleApiError({ error, logger, t });
      } finally {
        setIsUpdating(false);
      }
    });
  };

  const handleFileDoubleClick = (newHighlightedFile: CommonMediaFile) => {
    setHighlightedFile(newHighlightedFile);
    setPreviewModalProps(createPreviewModalProps({ isOpen: true, file: newHighlightedFile }));
  };

  const handlePreviewFileClick = () => {
    setPreviewModalProps(createPreviewModalProps({ isOpen: true, file: highlightedFile }));
  };

  const handlePreviewModalClose = () => {
    setPreviewModalProps(createPreviewModalProps({ isOpen: false }));
  };

  const handleUploadModalOk = async () => {
    setUploadModalProps(oldProps => ({ ...oldProps, isOpen: false }));
    try {
      setIsUpdating(true);
      const overview = await roomApiClient.getAllRoomMediaOverview();
      onAllRoomMediaOverviewChange(overview);
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUploadModalCancel = () => {
    setUploadModalProps(oldProps => ({ ...oldProps, isOpen: false }));
  };

  const handleUploadButtonClick = () => {
    filesViewerApiRef.current!.open();
  };

  const renderRoomSelect = () => {
    const { usedBytesByDocumentInputMediaItems } = allRoomMediaOverview!.roomStorageList.find(
      roomStorage => roomStorage.roomId === selectedRoomId
    )!;

    return (
      <div className="grid grid-flow-col grid-cols-[auto_1fr] items-baseline gap-5">
        <div className="grid grid-flow-col grid-cols-[auto_1fr] items-baseline gap-control-wide">
          <span className="text-foreground">{t('common:room')}:</span>
          <Select
            options={roomOptions}
            value={selectedRoomId}
            onChange={value => setSelectedRoomId(value as string)}
            popupMatchSelectWidth={false}
            className="w-[400px] phone:w-[200px]"
          />
        </div>
        <Tooltip title={t('roomSelectDetailsTooltip')}>
          <div className="grid cursor-help grid-flow-col [justify-content:start] gap-control text-destructive">
            <IconTextCaption />
            <div className="text-(length:--oma-font-size-xs) whitespace-nowrap">
              {prettyBytes(usedBytesByDocumentInputMediaItems, { locale: uiLocale })}
            </div>
          </div>
        </Tooltip>
      </div>
    );
  };

  const showEmptyState = !allRoomMediaOverview?.storagePlan && !allRoomMediaOverview?.usedBytes;

  return (
    <div className="StorageTab">
      <RoomMediaContextProvider context={roomMediaContext}>
        {!loading && !!showEmptyState && (
          <EmptyState icon={<PrivateIcon />} title={t('emptyStateTitle')} subtitle={t('emptyStateSubtitle')} />
        )}

        <section className="px-0 py-content">
          {!!loading && <Spinner />}

          {!loading && !showEmptyState && (
            <Fragment>
              <div className="mb-5 block">
                {!allRoomMediaOverview?.storagePlan && t('noStoragePlan')}
                {!!allRoomMediaOverview?.storagePlan && (
                  <div>
                    {t('storagePlanName')}: <b>{allRoomMediaOverview.storagePlan.name}</b>
                  </div>
                )}
              </div>
              {/* biome-ignore lint/complexity/noUselessFragments: kept as accepted by ESLint */}
              <Fragment>
                <div className="mb-5 flex w-full items-baseline">
                  <UsedStorage
                    usedBytes={allRoomMediaOverview.usedBytes}
                    maxBytes={allRoomMediaOverview.storagePlan?.maxBytes}
                    showLabel
                  />
                </div>
                {!!selectedRoomId && (
                  <Fragment>
                    <div className="h-[600px]">
                      <RoomMediaFilesViewer
                        canDelete
                        files={files}
                        customFilter={renderRoomSelect()}
                        isLoading={isUpdating}
                        apiRef={filesViewerApiRef}
                        highlightedFile={highlightedFile}
                        filesViewerDisplay={filesViewerDisplay}
                        onFileClick={handleFileClick}
                        onFilesDropped={handleFilesDropped}
                        onDeleteFileClick={handleDeleteFileClick}
                        onFileDoubleClick={handleFileDoubleClick}
                        onPreviewFileClick={handlePreviewFileClick}
                        onFilesViewerDisplayChange={setFilesViewerDisplay}
                      />
                    </div>
                    <div>
                      <UploadButton
                        uploadLimit={STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES}
                        disabled={loading || isUpdating || !allRoomMediaOverview?.storagePlan}
                        onClick={handleUploadButtonClick}
                      />
                    </div>
                  </Fragment>
                )}
              </Fragment>
            </Fragment>
          )}
        </section>
        <RoomMediaPreviewModal
          isOpen={previewModalProps.isOpen}
          file={previewModalProps.file!}
          onClose={handlePreviewModalClose}
        />
        <RoomMediaUploadModal {...uploadModalProps} onOk={handleUploadModalOk} onCancel={handleUploadModalCancel} />
      </RoomMediaContextProvider>
    </div>
  );
}

export default StorageTab;
