import type { ChangeEvent } from 'react';
import type { ClientDocumentInput } from '../../ui/client-types.ts';
import { cn } from 'cn';
import prettyBytes from 'pretty-bytes';
import EmptyState from '../empty-state.tsx';
import routes from '../../utils/routes.ts';
import Logger from '../../common/logger.ts';
import FilterInput from '../filter-input.tsx';
import { Spin } from '../spin.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { IconTextCaption, IconMessageDots } from '../icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import FilterIcon from '../icons/general/filter-icon.tsx';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import { useDateFormat, useLocale } from '../locale-context.tsx';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { confirmDocumentInputDelete } from '../confirmation-dialogs.tsx';
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import DocumentInputApiClient from '../../api-clients/document-input-api-client.ts';
import { useRoomMediaContext, useSetRoomMediaContext } from '../room-media-context.tsx';
import { commentsCountClassName, dangerActionButtonClassName } from '../utility-classes.ts';

const logger = new Logger(import.meta.url);

type RoomDocumentInputsProps = {
  roomId: string;
};

export default function RoomDocumentInputs({ roomId }: RoomDocumentInputsProps) {
  const { uiLocale } = useLocale();
  const { formatDate } = useDateFormat();
  const roomMediaContext = useRoomMediaContext();
  const { t } = useTranslation('roomDocumentInputs');
  const setRoomMediaContext = useSetRoomMediaContext()!;
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);
  const documentInputApiClient = useSessionAwareApiClient(DocumentInputApiClient);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [filterText, setFilterText] = useState<string | null>(null);
  const [documentInputs, setDocumentInputs] = useState<ClientDocumentInput[]>([]);
  const [filteredDocumentInputs, setFilteredDocumentInputs] = useState<ClientDocumentInput[]>([]);

  const loadInitialData = useCallback(async () => {
    try {
      setIsLoading(true);
      const documentInputApiResponse = await documentInputApiClient.getDocumentInputsByRoomId(roomId);
      setDocumentInputs(documentInputApiResponse.documentInputs);
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsLoading(false);
    }
  }, [roomId, documentInputApiClient, t]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    const lowerCasedFilter = (filterText || '').toLowerCase();

    const newFilteredDocumentInputs = lowerCasedFilter
      ? documentInputs.filter(documentInput => {
          const matchesDocumentTitle = documentInput.documentTitle!.toLowerCase().includes(lowerCasedFilter);
          const matchesUserDisplayName = documentInput.createdBy.displayName.toLowerCase().includes(lowerCasedFilter);
          return matchesDocumentTitle || matchesUserDisplayName;
        })
      : documentInputs;

    setFilteredDocumentInputs(newFilteredDocumentInputs);
  }, [documentInputs, filterText]);

  const handleFilterTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setFilterText(value);
  };

  const handleDeleteDocumentInput = async (documentInput: ClientDocumentInput) => {
    setIsSaving(true);
    try {
      await documentInputApiClient.hardDeleteDocumentInput(documentInput._id);
      const documentInputApiResponse = await documentInputApiClient.getDocumentInputsByRoomId(roomId);
      const singleRoomMediaOverview = await roomApiClient.getSingleRoomMediaOverview({ roomId });
      setDocumentInputs(documentInputApiResponse.documentInputs);
      setRoomMediaContext(oldContext => ({ ...oldContext!, singleRoomMediaOverview }));
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDocumentInputDeleteClick = (documentInput: ClientDocumentInput) => {
    confirmDocumentInputDelete(t, formatDate(documentInput.createdOn), () => handleDeleteDocumentInput(documentInput));
  };

  const renderDocumentInput = (documentInput: ClientDocumentInput) => {
    const url = routes.getDocumentInputUrl(documentInput._id);
    const userProfileUrl = routes.getUserProfileUrl(documentInput.createdBy._id);
    const commentsCount = Object.values(documentInput.sections!).flatMap(sectionData => sectionData.comments).length;
    const usedBytes =
      roomMediaContext?.singleRoomMediaOverview.roomStorage.usedBytesPerDocumentInput[documentInput._id] || 0;

    return (
      <div
        key={documentInput._id}
        className="flex items-start justify-between p-2.5 hovered:rounded-md hovered:bg-background-light"
      >
        <div className="grid grid-flow-col gap-2.5">
          <div className="w-[150px] text-(length:--oma-font-size-sm) text-foreground-secondary">
            {formatDate(documentInput.createdOn)}
          </div>
          <div className="grid grid-flow-row">
            <a href={url} className="truncate">
              {documentInput.documentTitle}
            </a>
            <a
              href={userProfileUrl}
              className="RoomDocumentInputs-inputLink RoomDocumentInputs-inputLink--user truncate"
            >
              {documentInput.createdBy.displayName}
            </a>
          </div>
        </div>
        <div className="ml-2.5 grid grid-flow-col gap-[15px]">
          <Tooltip title={t('storageSpaceTooltip')}>
            <div className="flex cursor-help items-center text-(length:--oma-font-size-xs)">
              {prettyBytes(usedBytes, { locale: uiLocale })}
            </div>
          </Tooltip>
          <Tooltip title={t('common:totalCommentsNumberTooltip')}>
            <div className="grid grid-flow-col items-center gap-[5px]">
              <IconMessageDots />
              <div className={cn(commentsCountClassName, 'cursor-help')}>{commentsCount}</div>
            </div>
          </Tooltip>
          <Tooltip title={t('common:delete')}>
            <Button
              variant="ghost"
              size="icon-sm"
              className={dangerActionButtonClassName}
              onClick={() => handleDocumentInputDeleteClick(documentInput)}
            >
              <DeleteIcon />
            </Button>
          </Tooltip>
        </div>
      </div>
    );
  };

  const showEmptyState = !documentInputs.length;

  return (
    <div className="RoomDocumentInputs">
      <Spin spinning={isLoading || isSaving}>
        {!!showEmptyState && (
          <EmptyState icon={<IconTextCaption />} title={t('emptyStateTitle')} subtitle={t('emptyStateSubtitle')} />
        )}
        {!showEmptyState && (
          <Fragment>
            <FilterInput
              className="RoomDocumentInputs-textFilter mb-[30px] max-w-[300px]"
              value={filterText!}
              onChange={handleFilterTextChange}
            />

            {!filteredDocumentInputs.length && (
              <EmptyState
                icon={<FilterIcon />}
                title={t('common:filterResultEmptyStateTitle')}
                subtitle={t('common:searchOrFilterResultEmptyStateSubtitle')}
              />
            )}

            {filteredDocumentInputs.map(renderDocumentInput)}
          </Fragment>
        )}
      </Spin>
    </div>
  );
}
