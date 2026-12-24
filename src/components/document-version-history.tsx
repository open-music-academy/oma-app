import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import routes from '../utils/routes.js';
import urlUtils from '../utils/url-utils.js';
import { useDateFormat } from './locale-context.jsx';
import { Timeline } from './timeline.tsx';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { getVersionedDocumentRevisions } from '../utils/document-utils.js';
import { ensureIsExcluded, ensureIsIncluded } from '../utils/array-utils.js';
import { IconEye, IconLink, IconArrowsLeftRight, IconArrowBackUp } from './icons/icons.tsx';
import {
  HistoryItem,
  HistoryItemActions,
  HistoryItemDot,
  HistoryItemHeader,
  HistoryItemRow,
  HistoryPanel
} from './history-panel.tsx';

type DocumentRevision = {
  _id: string;
  documentId: string;
  order: number;
  createdOn: string | Date;
  createdBy: { _id: string; displayName: string };
  createdBecause?: string;
};

type VersionedDocumentRevision = DocumentRevision & {
  version: number;
  versionText: string;
  isLatestVersion: boolean;
};

type DocumentVersionHistoryProps = {
  documentRevisions: DocumentRevision[];
  selectedDocumentRevision?: DocumentRevision | null;
  canRestore: boolean;
  onViewClick: (documentRevisionId: string) => void;
  onRestoreClick: (params: { documentRevisionId: string; documentId: string }) => void;
};

function DocumentVersionHistory({
  documentRevisions,
  selectedDocumentRevision = null,
  canRestore,
  onViewClick,
  onRestoreClick
}: DocumentVersionHistoryProps) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentVersionHistory');
  const [idsOfExpandedDocumentRevisions, setIdsOfExpandedDocumentRevisions] = useState<string[]>([]);

  const versionedDocumentRevisions = useMemo(
    () => getVersionedDocumentRevisions(documentRevisions, t) as VersionedDocumentRevision[],
    [documentRevisions, t]
  );

  const handleCollapseChange = (documentRevisionId: string, isOpen: boolean) => {
    if (isOpen) {
      setIdsOfExpandedDocumentRevisions(ensureIsIncluded(idsOfExpandedDocumentRevisions, documentRevisionId));
    } else {
      setIdsOfExpandedDocumentRevisions(ensureIsExcluded(idsOfExpandedDocumentRevisions, documentRevisionId));
    }
  };

  const handlePermalinkButtonClick = async (documentRevision: VersionedDocumentRevision) => {
    const permalinkUrl = urlUtils.createFullyQualifiedUrl(routes.getDocumentRevisionUrl(documentRevision._id));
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

  const handleCompareToLatestButtonClick = (documentRevision: VersionedDocumentRevision) => {
    const url = routes.getDocumentRevisionComparisonUrl({
      documentId: documentRevision.documentId,
      oldId: documentRevision._id,
      newId: versionedDocumentRevisions[0]._id
    });

    window.open(url, '_blank');
  };

  const handleRestoreButtonClick = (documentRevision: VersionedDocumentRevision) => {
    onRestoreClick({ documentRevisionId: documentRevision._id, documentId: documentRevision.documentId });
  };

  const renderTimelineItemActions = (documentRevision: VersionedDocumentRevision) => {
    return (
      <HistoryItemActions>
        <Tooltip title={t('common:permalinkButtonTooltip')}>
          <Button
            aria-label="Copy permalink"
            variant="outline"
            onClick={() => handlePermalinkButtonClick(documentRevision)}
            size="icon"
          >
            <IconLink />
          </Button>
        </Tooltip>
        {!!canRestore && (
          <Tooltip title={t('restoreButtonToltip')}>
            <Button
              aria-label="Restore"
              variant="outline"
              disabled={documentRevision.isLatestVersion}
              onClick={() => handleRestoreButtonClick(documentRevision)}
              size="icon"
            >
              <IconArrowBackUp />
            </Button>
          </Tooltip>
        )}
        {!documentRevision.isLatestVersion && (
          <Tooltip title={t('compareToLatestTooltip')}>
            <Button
              aria-label="Compare with latest version"
              variant="outline"
              disabled={documentRevision.isLatestVersion}
              onClick={() => handleCompareToLatestButtonClick(documentRevision)}
              size="icon"
            >
              <IconArrowsLeftRight />
            </Button>
          </Tooltip>
        )}
        <Tooltip title={t('viewButtonTooltip')}>
          <Button aria-label="View" variant="outline" onClick={() => onViewClick(documentRevision._id)} size="icon">
            <IconEye />
          </Button>
        </Tooltip>
      </HistoryItemActions>
    );
  };

  const renderTimelineItemContent = (documentRevision: VersionedDocumentRevision) => {
    return (
      <div>
        <HistoryItemRow label={t('common:user')} href={routes.getUserProfileUrl(documentRevision.createdBy._id)}>
          {documentRevision.createdBy.displayName}
        </HistoryItemRow>
        <HistoryItemRow label={t('common:id')}>{documentRevision._id}</HistoryItemRow>
        <HistoryItemRow label={t('reasonRowLabel')}>
          {documentRevision.createdBecause || t('reasonRowMissingValue')}
        </HistoryItemRow>
        {renderTimelineItemActions(documentRevision)}
      </div>
    );
  };

  const getActivityItem = (documentRevision: VersionedDocumentRevision) => {
    const isSelected = selectedDocumentRevision?._id === documentRevision._id;
    return {
      key: documentRevision._id,
      dot: <HistoryItemDot icon={isSelected ? <IconEye aria-label="Selected" /> : null} />,
      children: (
        <HistoryItem
          item={{
            key: documentRevision._id,
            label: (
              <HistoryItemHeader
                text={documentRevision.versionText}
                isOpen={idsOfExpandedDocumentRevisions.includes(documentRevision._id)}
                subtext={formatDate(documentRevision.createdOn)}
              />
            ),
            children: renderTimelineItemContent(documentRevision)
          }}
          onChange={activeKeys => handleCollapseChange(documentRevision._id, !!activeKeys.length)}
        />
      )
    };
  };

  return (
    <HistoryPanel>
      <Timeline mode="left" items={versionedDocumentRevisions.map(getActivityItem)} />
    </HistoryPanel>
  );
}

export default DocumentVersionHistory;
