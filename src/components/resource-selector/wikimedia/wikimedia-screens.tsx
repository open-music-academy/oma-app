import type { MediaSearchParams, WikimediaFile } from '../shared/types.ts';
import { toast } from 'sonner';
import urlUtils from '../../../utils/url-utils.ts';
import { useIsMounted } from '../../../ui/hooks.ts';
import { useService } from '../../container-context.ts';
import { ensureIsUnique } from '../../../utils/array-utils.ts';
import WikimediaSearchScreen from './wikimedia-search-screen.tsx';
import ResourcePreviewScreen from '../shared/resource-preview-screen.tsx';
import { MEDIA_SEARCH_RESOURCE_TYPE } from '../../../domain/constants.ts';
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import WikimediaApiClient from '../../../api-clients/wikimedia-api-client.ts';
import {
  mapSearchResourceTypeToWikimediaApiFileTypes,
  processWikimediaResponse
} from '../../../utils/wikimedia-utils.ts';
import { noop } from '../../../utils/noop.ts';

const SCREEN = {
  search: 'search',
  preview: 'preview'
};

type WikimediaScreensProps = {
  initialUrl?: string | null;
  onCancel?: () => void;
  onSelect?: (url: string) => void;
};

function WikimediaScreens({ initialUrl = null, onSelect = noop, onCancel = noop }: WikimediaScreensProps) {
  const wikimediaApiClient = useService(WikimediaApiClient);

  const isMounted = useIsMounted();
  const [files, setFiles] = useState<WikimediaFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [nextSearchOffset, setNextSearchOffset] = useState(0);
  const [highlightedFile, setHighlightedFile] = useState<WikimediaFile | null>(null);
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

  const fetchWikimediaFiles = useCallback(
    async ({ searchTerm, searchResourceType }: MediaSearchParams, searchOffset: number) => {
      if (!isMounted.current) {
        return;
      }

      try {
        setIsLoading(true);
        const fileTypes = mapSearchResourceTypeToWikimediaApiFileTypes(searchResourceType);
        const response = await wikimediaApiClient.queryMediaFiles({
          searchText: searchTerm,
          offset: searchOffset,
          fileTypes
        });

        const result = processWikimediaResponse(response);
        if (isMounted.current) {
          setNextSearchOffset(result.canContinue ? result.nextOffset : 0);
          setFiles(previousFiles => {
            return searchOffset !== 0
              ? ensureIsUnique([...previousFiles, ...result.files], file => file.url)
              : result.files;
          });
        }
      } catch (err) {
        toast.error((err as Error).message);
      } finally {
        setIsLoading(false);
      }
    },
    [wikimediaApiClient, isMounted]
  );

  const handleLoadMore = () => {
    fetchWikimediaFiles(searchParams, nextSearchOffset);
  };

  const handleFileClick = (newFile: WikimediaFile) => {
    setShowInitialFileHighlighting(false);
    setHighlightedFile(oldFile => (oldFile?.url === newFile.url ? null : newFile));
  };

  const handleFileDoubleClick = (newFile: WikimediaFile) => {
    onSelect(newFile.url);
  };

  const handleSelectInitialUrlClick = () => {
    onSelect(initialUrl!);
  };

  const handleSelectHighlightedFileClick = () => {
    onSelect(highlightedFile!.url);
  };

  const handlePreviewFileClick = () => {
    pushScreen(SCREEN.preview);
  };

  const handleOpenWikimediaPageClick = (file: WikimediaFile) => {
    window.open(file.pageUrl, '_blank');
  };

  const handleScreenBackClick = () => {
    popScreen();
  };

  const handleSearchParamsChange = (newSearchParams: MediaSearchParams) => {
    setSearchParams(newSearchParams);
  };

  useEffect(() => {
    if (!highlightedFile || screen !== SCREEN.search) {
      return;
    }

    const previouslyHighlightedFileStillExists = files.some(file => file.url === highlightedFile.url);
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
    setNextSearchOffset(0);
    fetchWikimediaFiles(searchParams, 0);
  }, [fetchWikimediaFiles, searchParams]);

  return (
    <Fragment>
      <WikimediaSearchScreen
        files={files}
        isLoading={isLoading}
        initialUrl={initialUrl}
        onCancelClick={onCancel}
        onLoadMore={handleLoadMore}
        searchParams={searchParams}
        onFileClick={handleFileClick}
        highlightedFile={highlightedFile}
        isHidden={screen !== SCREEN.search}
        canLoadMore={nextSearchOffset !== 0}
        onFileDoubleClick={handleFileDoubleClick}
        onPreviewFileClick={handlePreviewFileClick}
        onSearchParamsChange={handleSearchParamsChange}
        onSelectInitialUrlClick={handleSelectInitialUrlClick}
        onOpenWikimediaPageClick={handleOpenWikimediaPageClick}
        onSelectHighlightedFileClick={handleSelectHighlightedFileClick}
      />

      {screen === SCREEN.preview && (
        <ResourcePreviewScreen
          file={highlightedFile!}
          onCancelClick={onCancel}
          onBackClick={handleScreenBackClick}
          onSelectClick={handleSelectHighlightedFileClick}
        />
      )}
    </Fragment>
  );
}

export default WikimediaScreens;
