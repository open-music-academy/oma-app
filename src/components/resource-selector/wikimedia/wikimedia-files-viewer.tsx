import classNames from 'classnames';
import React, { memo } from 'react';
import type { MouseEvent } from 'react';
import { Spin } from '../../spin.tsx';
import { Tooltip } from '../../tooltip.tsx';
import EmptyState from '../../empty-state.tsx';
import { useTranslation } from 'react-i18next';
import { IconSearch } from '../../icons/icons.tsx';
import useInfiniteScrollModule from 'react-infinite-scroll-hook';
import PreviewIcon from '../../icons/general/preview-icon.tsx';
import WikimediaIcon from '../../icons/wikimedia/wikimedia-icon.tsx';
import type { WikimediaFile } from '../shared/types.ts';
import ActionButton, { ActionButtonGroup, ACTION_BUTTON_INTENT } from '../../action-button.tsx';

// The package is CommonJS with `exports.default`, which the bundler and Node take as the default export; TypeScript
// types the default import as the module object

// The package is CommonJS with `exports.default`, which the bundler and Node take as the default export; TypeScript
// types the default import as the module object
const useInfiniteScroll = useInfiniteScrollModule as unknown as (typeof useInfiniteScrollModule)['default'];

type FileHandler = (file: WikimediaFile) => void;

type WikimediaFilesViewerProps = {
  files: WikimediaFile[];
  isLoading?: boolean;
  searchTerm?: string | null;
  canLoadMore: boolean;
  selectedFileUrl?: string | null;
  onLoadMore: () => void;
  onFileClick: FileHandler;
  onFileDoubleClick: FileHandler;
  onPreviewFileClick: FileHandler;
  onOpenWikimediaPageClick: FileHandler;
};

function WikimediaFilesViewer({
  files,
  isLoading = false,
  searchTerm = null,
  canLoadMore,
  selectedFileUrl = null,
  onLoadMore,
  onFileClick,
  onFileDoubleClick,
  onPreviewFileClick,
  onOpenWikimediaPageClick
}: WikimediaFilesViewerProps) {
  const { t } = useTranslation('wikimediaFilesViewer');

  const [sentryRef, { rootRef }] = useInfiniteScroll({
    loading: isLoading,
    hasNextPage: canLoadMore,
    onLoadMore,
    disabled: false,
    rootMargin: '0px 0px 100px 0px'
  });

  const handleOpenWikimediaPageClick = (event: MouseEvent, file: WikimediaFile) => {
    event.stopPropagation();
    onOpenWikimediaPageClick(file);
  };

  const handlePreviewClick = (event: MouseEvent, file: WikimediaFile) => {
    event.stopPropagation();
    onPreviewFileClick(file);
  };

  const renderFile = (file: WikimediaFile) => {
    const isSelected = file.url === selectedFileUrl;
    const classes = classNames(
      'relative m-2.5 w-[80px] rounded-md p-[5px] hovered:rounded-md hovered:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)]',
      isSelected && 'bg-background-base'
    );

    const actionsClasses = classNames(
      'absolute top-[calc(var(--oma-control-height-sm)/-2)] right-[calc(var(--oma-control-height-sm)/-2)]',
      isSelected ? 'block' : 'hidden'
    );

    return (
      <div className={classes} key={file.url}>
        <Tooltip title={file.name} placement="bottom">
          <a
            className="block truncate text-center text-foreground no-underline select-none"
            onClick={() => onFileClick(file)}
            onDoubleClick={() => onFileDoubleClick(file)}
          >
            <div className="mb-[5px] flex h-[60px] items-center justify-center text-[length:60px]">
              <img className="max-h-full max-w-full" src={file.thumbnailUrl} />
            </div>
            <span className="select-none">{file.name}</span>
          </a>
        </Tooltip>
        <div className={actionsClasses} onClick={() => onFileClick(file)}>
          <ActionButtonGroup>
            <ActionButton
              title={t('openWikimediaPage')}
              icon={<WikimediaIcon />}
              intent={ACTION_BUTTON_INTENT.default}
              onClick={event => handleOpenWikimediaPageClick(event, file)}
              overlay
            />
            <ActionButton
              title={t('common:preview')}
              icon={<PreviewIcon />}
              onClick={event => handlePreviewClick(event, file)}
              overlay
            />
          </ActionButtonGroup>
        </div>
      </div>
    );
  };

  const renderSentry = () => {
    const classes = classNames(
      'relative m-2.5 h-[80px] w-[80px] items-center justify-center p-[5px]',
      canLoadMore ? 'flex' : 'hidden'
    );

    return (
      <div ref={sentryRef} className={classes} key="sentry">
        <Spin size="large" spinning={!!isLoading && !!files.length} />
      </div>
    );
  };

  const isInitialLoad = !!isLoading && !files.length;
  const showSearchResultEmptyState = !!searchTerm && !isLoading && !files.length;

  return (
    <div ref={rootRef} className="flex h-full flex-col [align-items:start] [justify-content:stretch]">
      {!!isInitialLoad && (
        <div className="absolute inset-0 grid content-center justify-center bg-[color-mix(in_srgb,var(--oma-background-light)_60%,transparent)]">
          <Spin size="large" />
        </div>
      )}
      {!!showSearchResultEmptyState && (
        <div className="m-auto flex h-full items-center [justify-content:stretch]">
          <EmptyState
            icon={<IconSearch />}
            title={t('common:searchResultEmptyStateTitle', { text: searchTerm })}
            subtitle={t('common:searchOrFilterResultEmptyStateSubtitle')}
          />
        </div>
      )}
      {!showSearchResultEmptyState && (
        <div ref={rootRef} className="relative h-full w-full overflow-auto">
          <div className="flex flex-row flex-wrap justify-start p-[5px]">
            {files.map(file => renderFile(file))}
            {renderSentry()}
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(WikimediaFilesViewer);
