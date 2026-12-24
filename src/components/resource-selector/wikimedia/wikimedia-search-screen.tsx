import { Button } from '../../ui/button.tsx';
import classNames from 'classnames';
import React, { useState } from 'react';
import type { ComponentType } from 'react';
import type { WikimediaFile } from '../shared/types.ts';
import EmptyState from '../../empty-state.tsx';
import { useTranslation } from 'react-i18next';
import { IconSearch } from '../../icons/icons.tsx';
import WikimediaFilesViewer from './wikimedia-files-viewer.tsx';
import JsResourceSearchBar from '../shared/resource-search-bar.jsx';
import JsSelectedResourceDisplay from '../shared/selected-resource-display.jsx';
import {
  resourceSelectorFooterButtonsClassName,
  resourceSelectorFooterRightAlignedClassName,
  resourceSelectorScreenClassName
} from '../../utility-classes.ts';

const SCREEN = {
  search: 'search',
  searchInvitation: 'search-invitation',
  initialUrlPreview: 'initial-url-preview'
};

type SearchParams = { searchTerm: string; searchResourceType: string };

type FileHandler = (file: WikimediaFile) => void;

// JavaScript modules whose inferred prop types are too narrow
const ResourceSearchBar = JsResourceSearchBar as unknown as ComponentType<{
  isLoading: boolean;
  initialSearchParams: SearchParams;
  onSearch: (searchParams: SearchParams) => void;
}>;
const SelectedResourceDisplay = JsSelectedResourceDisplay as unknown as ComponentType<{
  urlOrFile: string;
  footer: string;
}>;

type WikimediaSearchScreenProps = {
  files: WikimediaFile[];
  isHidden: boolean;
  isLoading: boolean;
  initialUrl?: string | null;
  canLoadMore: boolean;
  searchParams: SearchParams;
  highlightedFile?: WikimediaFile | null;
  onLoadMore: () => void;
  onFileClick: FileHandler;
  onCancelClick: () => void;
  onFileDoubleClick: FileHandler;
  onPreviewFileClick: FileHandler;
  onSearchParamsChange: (searchParams: SearchParams) => void;
  onSelectInitialUrlClick: () => void;
  onOpenWikimediaPageClick: FileHandler;
  onSelectHighlightedFileClick: () => void;
};

function WikimediaSearchScreen({
  files,
  isHidden,
  isLoading,
  initialUrl = null,
  canLoadMore,
  searchParams,
  highlightedFile = null,
  onLoadMore,
  onFileClick,
  onCancelClick,
  onFileDoubleClick,
  onPreviewFileClick,
  onSearchParamsChange,
  onSelectInitialUrlClick,
  onOpenWikimediaPageClick,
  onSelectHighlightedFileClick
}: WikimediaSearchScreenProps) {
  const { t } = useTranslation('wikimediaSearchScreen');
  const [hasSearchedAtLeastOnce, setHasSearchedAtLeastOnce] = useState(false);

  let currentScreen;
  let canSelectUrl;
  if (hasSearchedAtLeastOnce) {
    currentScreen = SCREEN.search;
    canSelectUrl = !!highlightedFile;
  } else if (initialUrl) {
    currentScreen = SCREEN.initialUrlPreview;
    canSelectUrl = true;
  } else {
    currentScreen = SCREEN.searchInvitation;
    canSelectUrl = false;
  }

  const handleSearch = (newSearchParams: SearchParams) => {
    setHasSearchedAtLeastOnce(true);
    onSearchParamsChange(newSearchParams);
  };

  const handleSelectClick = () => {
    switch (currentScreen) {
      case SCREEN.search:
        return onSelectHighlightedFileClick();
      case SCREEN.initialUrlPreview:
        return onSelectInitialUrlClick();
      default:
        throw new Error('No file selected');
    }
  };

  const showEmptyState = !initialUrl;

  return (
    <div className={classNames('relative h-full w-full', isHidden && 'invisible')}>
      <div className={resourceSelectorScreenClassName}>
        <ResourceSearchBar isLoading={isLoading} initialSearchParams={searchParams} onSearch={handleSearch} />
        {currentScreen === SCREEN.search && (
          <div className="mx-0 my-content h-full overflow-hidden rounded-md border border-border">
            <div className="h-full overflow-auto">
              <WikimediaFilesViewer
                files={files}
                isLoading={isLoading}
                searchTerm={searchParams.searchTerm}
                onLoadMore={onLoadMore}
                canLoadMore={canLoadMore}
                onFileClick={onFileClick}
                onFileDoubleClick={onFileDoubleClick}
                selectedFileUrl={highlightedFile?.url}
                onPreviewFileClick={onPreviewFileClick}
                onOpenWikimediaPageClick={onOpenWikimediaPageClick}
              />
            </div>
          </div>
        )}
        {currentScreen !== SCREEN.search && (
          <div className="m-content grid items-center overflow-auto">
            {!!showEmptyState && (
              <EmptyState
                icon={<IconSearch />}
                title={t('emptyStateTitle')}
                subtitle={t('common:mediaLibraryEmptyStateSubtitle')}
              />
            )}
            {!showEmptyState && (
              <SelectedResourceDisplay urlOrFile={initialUrl as string} footer={t('common:useSearchToChangeFile')} />
            )}
          </div>
        )}
        <div className={resourceSelectorFooterRightAlignedClassName}>
          <div className={resourceSelectorFooterButtonsClassName}>
            <Button variant="outline" onClick={onCancelClick}>
              {t('common:cancel')}
            </Button>
            <Button onClick={handleSelectClick} disabled={!canSelectUrl}>
              {t('common:select')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WikimediaSearchScreen;
