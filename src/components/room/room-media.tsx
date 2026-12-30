import type { ChangeEvent } from 'react';
import type { ClientRoomMediaItem } from '../../ui/client-types.ts';
import { firstBy as by } from 'thenby';
import prettyBytes from 'pretty-bytes';
import EmptyState from '../empty-state.tsx';
import Logger from '../../common/logger.ts';
import FilterInput from '../filter-input.tsx';
import { Spin } from '../spin.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.tsx';
import { useIsMounted } from '../../ui/hooks.ts';
import { IconDownload } from '../icons/icons.tsx';
import { useService } from '../container-context.ts';
import FilterIcon from '../icons/general/filter-icon.tsx';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import HttpClient from '../../api-clients/http-client.ts';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { handleApiError, handleError } from '../../ui/error-helper.ts';
import { confirmMediaFileHardDelete } from '../confirmation-dialogs.tsx';
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import { getResourceIconByResourceType } from '../../utils/resource-utils.ts';
import { useRoomMediaContext, useSetRoomMediaContext } from '../room-media-context.tsx';
import PrivateIcon from '../icons/general/private-icon.tsx';
import { actionButtonClassName, dangerActionButtonClassName } from '../utility-classes.ts';

const logger = new Logger(import.meta.url);

const MIN_DOWNLOAD_INTERVAL_IN_MS = 2000;

type RoomMediaProps = {
  roomId: string;
};

export default function RoomMedia({ roomId }: RoomMediaProps) {
  const isMounted = useIsMounted();
  const { uiLocale } = useLocale();
  const { t } = useTranslation('roomMedia');
  const httpClient = useService(HttpClient);
  const roomMediaContext = useRoomMediaContext();
  const setRoomMediaContext = useSetRoomMediaContext()!;
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [filterText, setFilterText] = useState<string | null>(null);
  const [roomMediaItems, setRoomMediaItems] = useState<ClientRoomMediaItem[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [filteredRoomMediaItems, setFilteredRoomMediaItems] = useState<ClientRoomMediaItem[]>([]);

  const loadInitialData = useCallback(async () => {
    try {
      setIsLoading(true);
      const singleRoomMediaOverview = await roomApiClient.getSingleRoomMediaOverview({ roomId });
      setRoomMediaItems(singleRoomMediaOverview.roomStorage.roomMediaItems);
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsLoading(false);
    }
  }, [roomId, roomApiClient, t]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    const lowerCasedFilter = (filterText || '').toLowerCase();
    const newFilteredRoomMediaItems = roomMediaItems
      .filter(item => !lowerCasedFilter || item.name.toLowerCase().includes(lowerCasedFilter))
      .sort(by(item => item.name));

    setFilteredRoomMediaItems(newFilteredRoomMediaItems);
  }, [roomMediaItems, filterText]);

  const downloadRoomMediaItems = async (roomMediaItemsToDownload: ClientRoomMediaItem[]) => {
    try {
      setIsDownloading(true);
      for (const roomMediaItem of roomMediaItemsToDownload) {
        await Promise.all([
          httpClient.download(roomMediaItem.url, roomMediaItem.name, true),
          new Promise(resolve => {
            setTimeout(resolve, MIN_DOWNLOAD_INTERVAL_IN_MS);
          })
        ]);
        if (!isMounted.current) {
          break;
        }
      }
    } catch (error) {
      handleError({ error, logger, t });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFilterTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setFilterText(value);
  };

  const handleDeleteRoomMediaItem = async (roomMediaItem: ClientRoomMediaItem) => {
    setIsSaving(true);
    try {
      const singleRoomMediaOverview = await roomApiClient.deleteRoomMedia({
        roomId,
        roomMediaItemId: roomMediaItem._id
      });
      setRoomMediaItems(singleRoomMediaOverview.roomStorage.roomMediaItems);
      setRoomMediaContext(oldContext => ({ ...oldContext!, singleRoomMediaOverview }));
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRoomMediaItemsDownloadClick = () => {
    downloadRoomMediaItems(filteredRoomMediaItems);
  };

  const handleRoomMediaItemDownloadClick = (roomMediaItem: ClientRoomMediaItem) => {
    downloadRoomMediaItems([roomMediaItem]);
  };

  const handleRoomMediaItemDeleteClick = (roomMediaItem: ClientRoomMediaItem) => {
    confirmMediaFileHardDelete(t, roomMediaItem.name, () => handleDeleteRoomMediaItem(roomMediaItem));
  };

  const renderRoomMediaItem = (roomMediaItem: ClientRoomMediaItem) => {
    const canDelete = roomMediaContext?.isDeletionEnabled || false;
    const Icon = getResourceIconByResourceType({ resourceType: roomMediaItem.resourceType });

    return (
      <div
        key={roomMediaItem._id}
        className="flex items-start justify-between p-2.5 hovered:rounded-md hovered:bg-background-light"
      >
        <div className="grid grid-flow-col gap-2.5">
          <div className="w-4">
            <Icon />
          </div>
          <div className="grid">
            <a href={roomMediaItem.url} className="RoomMedia-itemLink truncate">
              {roomMediaItem.name}
            </a>
          </div>
        </div>
        <div className="ml-2.5 grid grid-flow-col gap-[3px]">
          <div className="flex items-center px-[15px] py-0 text-(length:--oma-font-size-xs)">
            {prettyBytes(roomMediaItem.size, { locale: uiLocale })}
          </div>
          <Tooltip title={t('common:download')}>
            <Button
              variant="ghost"
              size="icon-sm"
              className={actionButtonClassName}
              onClick={() => handleRoomMediaItemDownloadClick(roomMediaItem)}
            >
              <IconDownload />
            </Button>
          </Tooltip>
          {!!canDelete && (
            <Tooltip title={t('common:delete')}>
              <Button
                variant="ghost"
                size="icon-sm"
                className={dangerActionButtonClassName}
                onClick={() => handleRoomMediaItemDeleteClick(roomMediaItem)}
              >
                <DeleteIcon />
              </Button>
            </Tooltip>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="RoomMedia">
      <Spin spinning={isLoading || isSaving || isDownloading}>
        {!roomMediaItems.length && (
          <EmptyState icon={<PrivateIcon />} title={t('emptyStateTitle')} subtitle={t('emptyStateSubtitle')} />
        )}
        {!!roomMediaItems.length && (
          <Fragment>
            <div className="mb-[30px] grid grid-cols-[1fr_auto] grid-rows-[auto] items-center gap-[15px] phone:grid-cols-[100%] phone:grid-rows-[repeat(1,auto)]">
              <FilterInput
                className="RoomMedia-textFilter w-full max-w-[300px] phone:max-w-none"
                value={filterText!}
                onChange={handleFilterTextChange}
              />
              <Button disabled={!filteredRoomMediaItems.length} onClick={handleRoomMediaItemsDownloadClick}>
                <IconDownload />
                {t('downloadAll')}
              </Button>
            </div>
            {!filteredRoomMediaItems.length && (
              <EmptyState
                icon={<FilterIcon />}
                title={t('common:filterResultEmptyStateTitle')}
                subtitle={t('common:searchOrFilterResultEmptyStateSubtitle')}
              />
            )}
            {filteredRoomMediaItems.map(renderRoomMediaItem)}
          </Fragment>
        )}
      </Spin>
    </div>
  );
}
