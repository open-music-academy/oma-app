import by from 'thenby';
import Spinner from './spinner.jsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import prettyBytes from 'pretty-bytes';
import routes from '../utils/routes.js';
import EmptyState from './empty-state.jsx';
import { useUser } from './user-context.jsx';
import CustomAlert from './custom-alert.tsx';
import urlUtils from '../utils/url-utils.js';
import { IconTextCaption, IconEye, IconLink } from './icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import EditIcon from './icons/general/edit-icon.jsx';
import { useDateFormat } from './locale-context.jsx';
import DeleteIcon from './icons/general/delete-icon.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { Collapse } from './collapse.tsx';
import { Timeline } from './timeline.tsx';
import { toast } from 'sonner';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { confirmDocumentInputDelete } from './confirmation-dialogs.jsx';
import { getVersionedDocumentRevisions } from '../utils/document-utils.js';
import { STORAGE_FILE_UPLOAD_LIMIT_IN_BYTES } from '../domain/constants.js';
import { documentInputShape, documentRevisionShape } from '../ui/default-prop-types.js';
import { fullsizeDangerActionButtonClassName } from './utility-classes.ts';

const PENDING_ITEM_KEY = 'pending';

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
}) {
  const user = useUser();
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentInputsPanel');

  const [expandedKeys, setExpandedKeys] = useState([]);

  const timelineEntries = useMemo(() => {
    const versionedDocumentRevisions = getVersionedDocumentRevisions(documentRevisions, t);

    const entries = documentInputs.map((input, index) => ({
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

    return entries.sort(by(x => x.isPending, 'desc').thenBy(x => x.createdOn, 'desc'));
  }, [documentInputs, documentRevisions, hasPendingInputChanges, inputSubmittingDisabled, t, user]);

  useEffect(() => {
    const possibleKeys = new Set(timelineEntries.map(entry => entry.key));
    setExpandedKeys(oldKeys => [PENDING_ITEM_KEY, ...oldKeys].filter(key => possibleKeys.has(key)));
  }, [timelineEntries]);

  const handlePermalinkButtonClick = async entry => {
    try {
      await window.navigator.clipboard.writeText(entry.permalinkUrl);
      toast.success(t('common:permalinkCopied'));
    } catch {
      const msg = (
        <span>
          <span>{t('common:permalinkCouldNotBeCopied')}:</span>
          <br />
          <a href={entry.permalinkUrl}>{entry.permalinkUrl}</a>
        </span>
      );
      toast.error(msg, { duration: 10000 });
    }
  };

  const handleDocumentInputDeleteClick = documentInput => {
    confirmDocumentInputDelete(t, formatDate(documentInput.createdOn), () => onDeleteClick(documentInput._id));
  };

  const renderTimelineItemDot = entry => {
    if (entry.isPending) {
      return (
        <div className="HistoryPanel-itemDot HistoryPanel-itemDot--icon">
          <EditIcon />
        </div>
      );
    }

    if (entry._id === selectedDocumentInputId) {
      return (
        <div className="HistoryPanel-itemDot HistoryPanel-itemDot--icon">
          <IconEye aria-label="Selected" />
        </div>
      );
    }

    return <div className="HistoryPanel-itemDot HistoryPanel-itemDot--circle" />;
  };

  const renderTimelineItemHeader = entry => {
    const isOpenPanel = expandedKeys.includes(entry.key);
    const userProfileUrl = routes.getUserProfileUrl(entry.createdBy._id);

    const headerText = entry.isPending
      ? t('pendingInputHeader')
      : t('existingInputHeader', { number: entry.displayNumber, date: formatDate(entry.createdOn) });

    return (
      <span className="HistoryPanel-itemHeader">
        <div className={classNames('HistoryPanel-itemHeaderText', { 'is-open-panel': isOpenPanel })}>{headerText}</div>
        {!!showUsers && (
          <div className="HistoryPanel-itemHeaderSubtext">
            <a
              className="HistoryPanel-itemContentRowValue HistoryPanel-itemContentRowValue--withoutLabel"
              href={userProfileUrl}
            >
              {entry.createdBy.displayName}
            </a>
          </div>
        )}
      </span>
    );
  };

  const renderTimelineItemActions = entry => {
    if (entry.isPending) {
      return <div className="HistoryPanel-itemInfo">{t('pendingInfoText')}</div>;
    }

    return (
      <div className="HistoryPanel-itemActions">
        <Tooltip title={t('common:permalinkButtonTooltip')}>
          <Button
            aria-label="Copy permalink"
            variant="outline"
            onClick={() => handlePermalinkButtonClick(entry)}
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
            onClick={() => onViewClick(entry._id)}
            size="icon"
          >
            <IconEye />
          </Button>
        </Tooltip>
        <Tooltip title={t('common:delete')}>
          <Button
            variant="outline"
            className={fullsizeDangerActionButtonClassName}
            onClick={() => handleDocumentInputDeleteClick(entry)}
            size="icon"
          >
            <DeleteIcon />
          </Button>
        </Tooltip>
      </div>
    );
  };

  const renderTimelineItemContent = entry => {
    const latestVersionText = entry.versionedDocumentRevision.isLatestVersion ? ` (${t('common:latest')})` : '';

    return (
      <div>
        <div className="HistoryPanel-itemContentRow">
          <div>{t('documentVersion')}: </div>
          <div className="HistoryPanel-itemContentRowValue">
            {entry.versionedDocumentRevision.version} {latestVersionText}
          </div>
        </div>
        {renderTimelineItemActions(entry)}
      </div>
    );
  };

  const getActivityItem = entry => {
    return {
      dot: renderTimelineItemDot(entry),
      children: (
        <div className="HistoryPanel-item">
          <Collapse
            ghost
            expandIconPosition="end"
            activeKey={expandedKeys}
            onChange={setExpandedKeys}
            items={[
              {
                key: entry.key,
                label: renderTimelineItemHeader(entry),
                showArrow: !entry.isPending,
                collapsible: entry.isPending ? 'icon' : 'header',
                children: renderTimelineItemContent(entry)
              }
            ]}
          />
        </div>
      )
    };
  };

  return (
    <div className="HistoryPanel">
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
    </div>
  );
}

DocumentInputsPanel.propTypes = {
  loading: PropTypes.bool.isRequired,
  hasPendingInputChanges: PropTypes.bool.isRequired,
  pendingFilesSize: PropTypes.number.isRequired,
  inputSubmittingDisabled: PropTypes.bool.isRequired,
  documentInputs: PropTypes.arrayOf(documentInputShape).isRequired,
  selectedDocumentInputId: PropTypes.string,
  documentRevisions: PropTypes.arrayOf(documentRevisionShape).isRequired,
  showUsers: PropTypes.bool.isRequired,
  onViewClick: PropTypes.func.isRequired,
  onDeleteClick: PropTypes.func.isRequired
};

export default DocumentInputsPanel;
