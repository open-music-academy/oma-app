import type { MediaLibraryItem, MediaLibraryItemMetadata, MediaSearchParams } from '../shared/types.ts';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import urlUtils from '../../../utils/url-utils.ts';
import { useIsMounted } from '../../../ui/hooks.ts';
import { useService } from '../../container-context.ts';
import { replaceItem } from '../../../utils/array-utils.ts';
import ClientConfig from '../../../bootstrap/client-config.ts';
import MediaLibraryEditScreen from './media-library-edit-screen.tsx';
import { useSessionAwareApiClient } from '../../../ui/api-helper.ts';
import MediaLibrarySearchScreen from './media-library-search-screen.tsx';
import MediaLibraryUploadScreen from './media-library-upload-screen.tsx';
import { getCookie, setSessionCookie } from '../../../common/cookie.ts';
import ResourcePreviewScreen from '../shared/resource-preview-screen.tsx';
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import { MEDIA_SEARCH_RESOURCE_TYPE } from '../../../domain/constants.ts';
import MediaLibraryApiClient from '../../../api-clients/media-library-api-client.ts';
import { confirmMediaFileSoftDelete, confirmPublicUploadLiability } from '../../confirmation-dialogs.tsx';
import { mapMediaSearchResourceTypeToMediaLibraryResourceTypes } from '../../../utils/media-library-utils.ts';
import { noop } from '../../../utils/noop.ts';

const SCREEN = {
  search: 'search',
  upload: 'upload',
  preview: 'preview',
  edit: 'edit'
};

type MediaLibraryScreensProps = {
  initialUrl?: string | null;
  onCancel?: () => void;
  onSelect?: (url: string) => void;
};

function MediaLibraryScreens({ initialUrl = null, onSelect = noop, onCancel = noop }: MediaLibraryScreensProps) {
  const { t } = useTranslation();
  const isMounted = useIsMounted();
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);

  const [files, setFiles] = useState<MediaLibraryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filesToUpload, setFilesToUpload] = useState<File[]>([]);
  const [highlightedFile, setHighlightedFile] = useState<MediaLibraryItem | null>(null);
  const { uploadLiabilityCookieName } = useService(ClientConfig);
  const [screenStack, setScreenStack] = useState<string[]>([SCREEN.search]);
  const [showInitialFileHighlighting, setShowInitialFileHighlighting] = useState(true);
  const [searchParams, setSearchParams] = useState<MediaSearchParams>({
    searchTerm: '',
    searchResourceType: MEDIA_SEARCH_RESOURCE_TYPE.any
  });

  const screen = screenStack[screenStack.length - 1];
  const pushScreen = (newScreen: string) =>
    setScreenStack(oldVal => (oldVal[oldVal.length - 1] !== newScreen ? [...oldVal, newScreen] : oldVal));
  const popScreen = () => setScreenStack(oldVal => (oldVal.length > 1 ? oldVal.slice(0, -1) : oldVal));

  const queryMediaLibraryItems = useCallback(
    async ({ searchTerm, searchResourceType }: MediaSearchParams) => {
      if (!isMounted.current) {
        return;
      }

      try {
        setIsLoading(true);
        const resourceTypes = mapMediaSearchResourceTypeToMediaLibraryResourceTypes(searchResourceType);
        const foundItems = await mediaLibraryApiClient.queryMediaLibraryItems({ query: searchTerm, resourceTypes });
        if (isMounted.current) {
          setFiles(foundItems);
        }
      } catch (err) {
        toast.error((err as Error).message);
      } finally {
        setIsLoading(false);
      }
    },
    [mediaLibraryApiClient, isMounted]
  );

  const handleFilesDrop = async (fs: File[]) => {
    const checkPreconditions = () => {
      return new Promise(resolve => {
        if (!getCookie(uploadLiabilityCookieName)) {
          confirmPublicUploadLiability(
            t,
            () => {
              setSessionCookie(uploadLiabilityCookieName, 'true');
              resolve(true);
            },
            () => resolve(false)
          );
        } else {
          resolve(true);
        }
      });
    };

    const preconditionsAreMet = await checkPreconditions();
    if (!preconditionsAreMet || !fs.length) {
      return;
    }

    setFilesToUpload(fs);
    pushScreen(SCREEN.upload);
  };

  const handleFileClick = (newFile: MediaLibraryItem) => {
    setShowInitialFileHighlighting(false);
    setHighlightedFile(oldFile => (oldFile?.portableUrl === newFile.portableUrl ? null : newFile));
  };

  const handleFileDoubleClick = (newFile: MediaLibraryItem) => {
    onSelect(newFile.portableUrl);
  };

  const handleSelectInitialUrlClick = () => {
    onSelect(initialUrl!);
  };

  const handleSelectHighlightedFileClick = () => {
    onSelect(highlightedFile!.portableUrl);
  };

  const handleUploadScreenSelectUrl = (newUrl: string) => {
    onSelect(newUrl);
  };

  const handleDeleteFileClick = (file: MediaLibraryItem) => {
    confirmMediaFileSoftDelete(t, file.name, async () => {
      await mediaLibraryApiClient.deleteMediaLibraryItem({ mediaLibraryItemId: file._id });
      setFiles(oldItems => oldItems.filter(item => item.portableUrl !== file.portableUrl));
      setHighlightedFile(oldFile => (oldFile!.portableUrl !== file.portableUrl ? oldFile : null));
    });
  };

  const handleEditFileClick = (file: MediaLibraryItem) => {
    setHighlightedFile(file);
    pushScreen(SCREEN.edit);
  };

  const handlePreviewFileClick = (file: MediaLibraryItem) => {
    setHighlightedFile(file);
    pushScreen(SCREEN.preview);
  };

  const handleScreenBackClick = () => {
    popScreen();
  };

  const handleSaveEditedMetadataClick = async ({
    shortDescription,
    languages,
    licenses,
    allRightsReserved,
    tags
  }: MediaLibraryItemMetadata) => {
    const editedFile = await mediaLibraryApiClient.updateMediaLibraryItem({
      mediaLibraryItemId: highlightedFile!._id,
      shortDescription,
      languages,
      licenses,
      allRightsReserved,
      tags
    });
    const oldFile = files.find(file => file._id === editedFile._id);
    const newFile = { ...oldFile, ...editedFile };

    const newFiles = replaceItem(files, newFile);
    setFiles(newFiles);
    setHighlightedFile(newFile);

    toast.success(t('common:changesSavedSuccessfully'));
    popScreen();
  };

  const handleSearchParamsChange = (newSearchParams: MediaSearchParams) => {
    setSearchParams(newSearchParams);
  };

  useEffect(() => {
    if (screen !== SCREEN.upload) {
      setFilesToUpload([]);
    }

    if (!highlightedFile || screen !== SCREEN.search) {
      return;
    }

    const previouslyHighlightedFileStillExists = files.some(file => file.portableUrl === highlightedFile.portableUrl);
    if (!previouslyHighlightedFileStillExists) {
      setHighlightedFile(null);
    }
  }, [screen, searchParams.searchTerm, highlightedFile, files]);

  useEffect(() => {
    if (!files.length || !showInitialFileHighlighting) {
      return;
    }

    const initialResourceName = urlUtils.getFileName(initialUrl);

    if (initialResourceName) {
      const preSelectedFile = files.find(file => file.name === initialResourceName);
      setHighlightedFile(preSelectedFile ?? null);
    }
  }, [initialUrl, showInitialFileHighlighting, files]);

  useEffect(() => {
    if (!searchParams.searchTerm) {
      return;
    }

    setFiles([]);
    queryMediaLibraryItems(searchParams);
  }, [queryMediaLibraryItems, searchParams]);

  return (
    <Fragment>
      <MediaLibrarySearchScreen
        files={files}
        isLoading={isLoading}
        initialUrl={initialUrl}
        searchParams={searchParams}
        highlightedFile={highlightedFile}
        isHidden={screen !== SCREEN.search}
        onCancelClick={onCancel}
        onFilesDrop={handleFilesDrop}
        onFileClick={handleFileClick}
        onFileDoubleClick={handleFileDoubleClick}
        onEditFileClick={handleEditFileClick}
        onDeleteFileClick={handleDeleteFileClick}
        onPreviewFileClick={handlePreviewFileClick}
        onSearchParamsChange={handleSearchParamsChange}
        onSelectInitialUrlClick={handleSelectInitialUrlClick}
        onSelectHighlightedFileClick={handleSelectHighlightedFileClick}
      />
      {screen === SCREEN.upload && (
        <MediaLibraryUploadScreen
          initialFiles={filesToUpload}
          onCancelClick={onCancel}
          onBackClick={handleScreenBackClick}
          onSelectUrl={handleUploadScreenSelectUrl}
        />
      )}
      {screen === SCREEN.preview && (
        <ResourcePreviewScreen
          file={highlightedFile!}
          renderMediaLibraryMetadata
          onCancelClick={onCancel}
          onBackClick={handleScreenBackClick}
          onSelectClick={handleSelectHighlightedFileClick}
        />
      )}
      {screen === SCREEN.edit && (
        <MediaLibraryEditScreen
          file={highlightedFile!}
          onCancelClick={onCancel}
          onBackClick={handleScreenBackClick}
          onSaveClick={handleSaveEditedMetadataClick}
        />
      )}
    </Fragment>
  );
}

export default MediaLibraryScreens;
