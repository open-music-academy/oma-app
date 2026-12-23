import PropTypes from 'prop-types';
import classNames from 'classnames';
import routes from '../utils/routes.js';
import urlUtils from '../utils/url-utils.js';
import { useTranslation } from 'react-i18next';
import React, { useMemo, useState } from 'react';
import { useDateFormat } from './locale-context.jsx';
import { documentRevisionShape } from '../ui/default-prop-types.js';
import { Collapse } from './collapse.tsx';
import { Timeline } from './timeline.tsx';
import { toast } from 'sonner';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { getVersionedDocumentRevisions } from '../utils/document-utils.js';
import { ensureIsExcluded, ensureIsIncluded } from '../utils/array-utils.js';
import { IconEye, IconLink, IconArrowsLeftRight, IconArrowBackUp } from './icons/icons.tsx';

function DocumentVersionHistory({
  documentRevisions,
  selectedDocumentRevision = null,
  canRestore,
  onViewClick,
  onRestoreClick
}) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentVersionHistory');
  const [idsOfExpandedDocumentRevisions, setIdsOfExpandedDocumentRevisions] = useState([]);

  const versionedDocumentRevisions = useMemo(
    () => getVersionedDocumentRevisions(documentRevisions, t),
    [documentRevisions, t]
  );

  const handleCollapseChange = (documentRevisionId, isOpen) => {
    if (isOpen) {
      setIdsOfExpandedDocumentRevisions(ensureIsIncluded(idsOfExpandedDocumentRevisions, documentRevisionId));
    } else {
      setIdsOfExpandedDocumentRevisions(ensureIsExcluded(idsOfExpandedDocumentRevisions, documentRevisionId));
    }
  };

  const handlePermalinkButtonClick = async documentRevision => {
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

  const handleCompareToLatestButtonClick = documentRevision => {
    const url = routes.getDocumentRevisionComparisonUrl({
      documentId: documentRevision.documentId,
      oldId: documentRevision._id,
      newId: versionedDocumentRevisions[0]._id
    });

    window.open(url, '_blank');
  };

  const handleRestoreButtonClick = documentRevision => {
    onRestoreClick({ documentRevisionId: documentRevision._id, documentId: documentRevision.documentId });
  };

  const renderTimelineItemDot = documentRevision => {
    const isSelectedDocumentRevision = selectedDocumentRevision?._id === documentRevision._id;

    if (isSelectedDocumentRevision) {
      return (
        <div className="HistoryPanel-itemDot HistoryPanel-itemDot--icon">
          <IconEye aria-label="Selected" />
        </div>
      );
    }

    return <div className="HistoryPanel-itemDot HistoryPanel-itemDot--circle" />;
  };

  const renderTimelineItemHeader = documentRevision => {
    const isOpenPanel = idsOfExpandedDocumentRevisions.includes(documentRevision._id);

    return (
      <span className="HistoryPanel-itemHeader">
        <div className={classNames('HistoryPanel-itemHeaderText', { 'is-open-panel': isOpenPanel })}>
          {documentRevision.versionText}
        </div>
        <div className="HistoryPanel-itemHeaderSubtext">{formatDate(documentRevision.createdOn)}</div>
      </span>
    );
  };

  const renderTimelineItemActions = documentRevision => {
    return (
      <div className="HistoryPanel-itemActions">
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
      </div>
    );
  };

  const renderTimelineItemContent = documentRevision => {
    const userProfileUrl = routes.getUserProfileUrl(documentRevision.createdBy._id);

    return (
      <div>
        <div className="HistoryPanel-itemContentRow">
          <div>{t('common:user')}:</div>
          <a className="HistoryPanel-itemContentRowValue" href={userProfileUrl}>
            {documentRevision.createdBy.displayName}
          </a>
        </div>
        <div className="HistoryPanel-itemContentRow">
          <div>{t('common:id')}:</div>
          <div className="HistoryPanel-itemContentRowValue">{documentRevision._id}</div>
        </div>
        <div className="HistoryPanel-itemContentRow">
          <div>{t('reasonRowLabel')}:</div>
          <div className="HistoryPanel-itemContentRowValue">
            {documentRevision.createdBecause || t('reasonRowMissingValue')}
          </div>
        </div>
        {renderTimelineItemActions(documentRevision)}
      </div>
    );
  };

  const getActivityItem = documentRevision => {
    return {
      dot: renderTimelineItemDot(documentRevision),
      children: (
        <div className="HistoryPanel-item">
          <Collapse
            ghost
            expandIconPosition="end"
            items={[
              {
                key: documentRevision._id,
                label: renderTimelineItemHeader(documentRevision),
                children: renderTimelineItemContent(documentRevision)
              }
            ]}
            onChange={activeKeys => handleCollapseChange(documentRevision._id, !!activeKeys.length)}
          />
        </div>
      )
    };
  };

  return (
    <div className="HistoryPanel">
      <Timeline mode="left" items={versionedDocumentRevisions.map(getActivityItem)} />
    </div>
  );
}

DocumentVersionHistory.propTypes = {
  documentRevisions: PropTypes.arrayOf(documentRevisionShape).isRequired,
  selectedDocumentRevision: documentRevisionShape,
  canRestore: PropTypes.bool.isRequired,
  onViewClick: PropTypes.func.isRequired,
  onRestoreClick: PropTypes.func.isRequired
};

export default DocumentVersionHistory;
