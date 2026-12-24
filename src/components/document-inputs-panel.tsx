import { firstBy } from 'thenby';
import prettyBytes from 'pretty-bytes';
import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import Spinner from './spinner.jsx';
import routes from '../utils/routes.js';
import EmptyState from './empty-state.tsx';
import { useUser } from './user-context.jsx';
import CustomAlert from './custom-alert.tsx';
import urlUtils from '../utils/url-utils.js';
import { IconTextCaption, IconEye, IconLink } from './icons/icons.tsx';
import EditIcon from './icons/general/edit-icon.jsx';
import { useDateFormat } from './locale-context.jsx';
import DeleteIcon from './icons/general/delete-icon.jsx';
import { Timeline } from './timeline.tsx';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { confirmDocumentInputDelete } from './confirmation-dialogs.jsx';
import { getVersionedDocumentRevisions } from '../utils/document-utils.js';
import { STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../domain/constants.js';
import { fullsizeDangerActionButtonClassName } from './utility-classes.ts';
import {
  HistoryItem,
  HistoryItemActions,
  HistoryItemDot,
  HistoryItemHeader,
  HistoryItemInfo,
  HistoryItemRow,
  HistoryPanel,
  historyItemValueClassName
} from './history-panel.tsx';

const PENDING_ITEM_KEY = 'pending';

type UserRef = { _id: string; displayName: string };

type DocumentInput = {
  _id: string;
  documentRevisionId: string;
  createdOn: string | Date;
  createdBy: UserRef;
};

type DocumentRevision = {
  _id: string;
  order: number;
};

type VersionedDocumentRevision = DocumentRevision & {
  version: number;
  isLatestVersion: boolean;
};

type TimelineEntry = {
  _id: string | null;
  key: string;
  displayNumber: number | null;
  createdOn: string | Date | null;
  createdBy: UserRef;
  versionedDocumentRevision: VersionedDocumentRevision | undefined;
  permalinkUrl: string | null;
  isPending: boolean;
};

type DocumentInputsPanelProps = {
  loading: boolean;
  hasPendingInputChanges: boolean;
  pendingFilesSize: number;
  inputSubmittingDisabled: boolean;
  documentInputs: DocumentInput[];
  selectedDocumentInputId?: string | null;
  documentRevisions: DocumentRevision[];
  showUsers: boolean;
  onViewClick: (documentInputId: string) => void;
  onDeleteClick: (documentInputId: string) => void;
};

function DocumentInputsPanel({
  loading,
  hasPendingInputChanges,
  pendingFilesSize,
  inputSubmittingDisabled,
  documentInputs,
  selectedDocumentInputId = null,
  documentRevisions,
  showUsers,
  onViewClick,
  onDeleteClick
}: DocumentInputsPanelProps) {
  const user = useUser() as UserRef;
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentInputsPanel');

  const [expandedKeys, setExpandedKeys] = useState<string[]>([]);

  const timelineEntries = useMemo(() => {
    const versionedDocumentRevisions = getVersionedDocumentRevisions(
      documentRevisions,
      t
    ) as VersionedDocumentRevision[];

    const entries: TimelineEntry[] = documentInputs.map((input, index) => ({
      _id: input._id,
      key: input._id,
      displayNumber: documentInputs.length - index,
      createdOn: input.createdOn,
      createdBy: input.createdBy,
      versionedDocumentRevision: versionedDocumentRevisions.find(revision => revision._id === input.documentRevisionId),
      permalinkUrl: urlUtils.createFullyQualifiedUrl(routes.getDocumentInputUrl(input._id)),
      isPending: false
    }));

    if (hasPendingInputChanges && !inputSubmittingDisabled) {
      entries.unshift({
        _id: null,
        key: PENDING_ITEM_KEY,
        displayNumber: null,
        createdOn: null,
        createdBy: user,
        versionedDocumentRevision: versionedDocumentRevisions.find(revision => revision.isLatestVersion),
        permalinkUrl: null,
        isPending: true
      });
    }

    return entries.sort(firstBy((x: TimelineEntry) => x.isPending, 'desc').thenBy(x => x.createdOn, 'desc'));
  }, [documentInputs, documentRevisions, hasPendingInputChanges, inputSubmittingDisabled, t, user]);

  useEffect(() => {
    const possibleKeys = new Set(timelineEntries.map(entry => entry.key));
    setExpandedKeys(oldKeys => [PENDING_ITEM_KEY, ...oldKeys].filter(key => possibleKeys.has(key)));
  }, [timelineEntries]);

  const handlePermalinkButtonClick = async (permalinkUrl: string) => {
    try {
      await window.navigator.clipboard.writeText(permalinkUrl);
      toast.success(t('common:permalinkCopied'));
    } catch {
      const msg = (
        <span>
          <span>{t('common:permalinkCouldNotBeCopied')}:</span>
          <br />
          <a href={permalinkUrl}>{permalinkUrl}</a>
        </span>
      );
      toast.error(msg, { duration: 10000 });
    }
  };

  const handleDocumentInputDeleteClick = (documentInputId: string, createdOn: string | Date | null) => {
    confirmDocumentInputDelete(t, formatDate(createdOn), () => onDeleteClick(documentInputId));
  };

  const renderTimelineItemDot = (entry: TimelineEntry) => {
    if (entry.isPending) {
      return <HistoryItemDot icon={<EditIcon />} />;
    }
    if (entry._id === selectedDocumentInputId) {
      return <HistoryItemDot icon={<IconEye aria-label="Selected" />} />;
    }
    return <HistoryItemDot />;
  };

  const renderTimelineItemHeader = (entry: TimelineEntry) => {
    const headerText = entry.isPending
      ? t('pendingInputHeader')
      : t('existingInputHeader', { number: entry.displayNumber, date: formatDate(entry.createdOn) });

    return (
      <HistoryItemHeader
        text={headerText}
        isOpen={expandedKeys.includes(entry.key)}
        subtext={
          !!showUsers && (
            <a className={historyItemValueClassName} href={routes.getUserProfileUrl(entry.createdBy._id)}>
              {entry.createdBy.displayName}
            </a>
          )
        }
      />
    );
  };

  const renderTimelineItemActions = (entry: TimelineEntry) => {
    const { _id: documentInputId, permalinkUrl } = entry;
    if (entry.isPending || !documentInputId || !permalinkUrl) {
      return <HistoryItemInfo>{t('pendingInfoText')}</HistoryItemInfo>;
    }

    return (
      <HistoryItemActions>
        <Tooltip title={t('common:permalinkButtonTooltip')}>
          <Button
            aria-label="Copy permalink"
            variant="outline"
            onClick={() => handlePermalinkButtonClick(permalinkUrl)}
            size="icon"
          >
            <IconLink />
          </Button>
        </Tooltip>
        <Tooltip title={t('viewButtonTooltip')}>
          <Button
            aria-label="View"
            variant="outline"
            disabled={hasPendingInputChanges}
            onClick={() => onViewClick(documentInputId)}
            size="icon"
          >
            <IconEye />
          </Button>
        </Tooltip>
        <Tooltip title={t('common:delete')}>
          <Button
            variant="outline"
            className={fullsizeDangerActionButtonClassName}
            onClick={() => handleDocumentInputDeleteClick(documentInputId, entry.createdOn)}
            size="icon"
          >
            <DeleteIcon />
          </Button>
        </Tooltip>
      </HistoryItemActions>
    );
  };

  const renderTimelineItemContent = (entry: TimelineEntry) => {
    const latestVersionText = entry.versionedDocumentRevision?.isLatestVersion ? ` (${t('common:latest')})` : '';

    return (
      <div>
        <HistoryItemRow label={t('documentVersion')}>
          {entry.versionedDocumentRevision?.version} {latestVersionText}
        </HistoryItemRow>
        {renderTimelineItemActions(entry)}
      </div>
    );
  };

  const getActivityItem = (entry: TimelineEntry) => {
    return {
      key: entry.key,
      dot: renderTimelineItemDot(entry),
      children: (
        <HistoryItem
          activeKey={expandedKeys}
          onChange={setExpandedKeys}
          item={{
            key: entry.key,
            label: renderTimelineItemHeader(entry),
            showArrow: !entry.isPending,
            collapsible: entry.isPending ? 'icon' : 'header',
            children: renderTimelineItemContent(entry)
          }}
        />
      )
    };
  };

  return (
    <HistoryPanel>
      {!!inputSubmittingDisabled && <CustomAlert message={t('inputSubmittingDisabledAlert')} type="error" />}
      {pendingFilesSize > STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES && (
        <CustomAlert
          message={t('uploadLimitExceededAlert', {
            actualSize: prettyBytes(pendingFilesSize),
            maxSize: prettyBytes(STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES)
          })}
          type="error"
        />
      )}
      {!!loading && <Spinner />}
      {!loading && !timelineEntries.length && (
        <EmptyState
          icon={<IconTextCaption />}
          title={t('emptyStateTitle')}
          subtitle={t(inputSubmittingDisabled ? 'emptyStateSubtitleDisabled' : 'emptyStateSubtitle')}
        />
      )}
      {!loading && !!timelineEntries.length && <Timeline mode="left" items={timelineEntries.map(getActivityItem)} />}
    </HistoryPanel>
  );
}

export default DocumentInputsPanel;
