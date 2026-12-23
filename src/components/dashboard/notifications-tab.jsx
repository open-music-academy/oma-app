import React from 'react';
import PropTypes from 'prop-types';
import Spinner from '../spinner.jsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import routes from '../../utils/routes.js';
import EmptyState from '../empty-state.jsx';
import { IconTextCaption, IconBell } from '../icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import { useDateFormat } from '../locale-context.jsx';
import CloseIcon from '../icons/general/close-icon.jsx';
import { EVENT_TYPE } from '../../domain/constants.js';
import CommentIcon from '../icons/general/comment-icon.jsx';
import MessageIcon from '../icons/general/message-icon.jsx';
import WriteIconIcon from '../icons/general/write-icon.jsx';
import { notificationGroupShape } from '../../ui/default-prop-types.js';

function NotificationsTab({ loading, notificationGroups, onRemoveNotificationGroup, onRemoveNotifications }) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('notificationsTab');

  const renderNotificationGroup = notificationGroup => {
    let icon;
    let href;
    let title;
    let description;

    const roomNotAvailable = !notificationGroup.eventParams.room;
    const documentNotAvailable = !notificationGroup.eventParams.document;
    const documentInputNotAvailable = !notificationGroup.eventParams.documentInput;

    if (notificationGroup.eventType === EVENT_TYPE.documentRevisionCreated) {
      icon = <WriteIconIcon />;
      title = documentNotAvailable ? t('common:documentNotAvailable') : notificationGroup.eventParams.document.title;
      href = documentNotAvailable ? null : routes.getDocUrl({ id: notificationGroup.eventParams.document._id });

      if (!notificationGroup.eventParams.document) {
        description = t('documentRevisionCreatedNotification');
      } else {
        description = notificationGroup.eventParams.document.roomId
          ? t('roomDocumentRevisionCreatedNotification')
          : t('publicDocumentRevisionCreatedNotification');
      }
    }

    if (notificationGroup.eventType === EVENT_TYPE.documentCommentCreated) {
      icon = <CommentIcon />;
      title = documentNotAvailable ? t('common:documentNotAvailable') : notificationGroup.eventParams.document.title;
      href = documentNotAvailable ? null : routes.getDocUrl({ id: notificationGroup.eventParams.document._id });

      if (!notificationGroup.eventParams.document) {
        description = t('documentCommentCreatedNotification');
      } else {
        description = notificationGroup.eventParams.document.roomId
          ? t('roomDocumentCommentCreatedNotification')
          : t('publicDocumentCommentCreatedNotification');
      }
    }

    if (notificationGroup.eventType === EVENT_TYPE.roomMessageCreated) {
      icon = <MessageIcon />;
      title = roomNotAvailable ? t('common:roomNotAvailable') : notificationGroup.eventParams.room.name;
      href = roomNotAvailable ? null : routes.getRoomUrl({ id: notificationGroup.eventParams.room._id });
      description = t('roomMessageCreatedNotification');
    }

    if (notificationGroup.eventType === EVENT_TYPE.documentInputCreated) {
      icon = <IconTextCaption />;
      const documentTitle = notificationGroup.eventParams.document?.title;
      title = documentInputNotAvailable ? t('documentInputNotAvailable') : documentTitle;
      href = documentInputNotAvailable
        ? null
        : routes.getDocumentInputUrl(notificationGroup.eventParams.documentInput._id);
      description = t('documentInputCreatedNotification');
    }

    if (notificationGroup.eventType === EVENT_TYPE.documentInputCommentCreated) {
      icon = <CommentIcon />;
      const documentTitle = notificationGroup.eventParams.document?.title;
      title = documentInputNotAvailable ? t('documentInputNotAvailable') : documentTitle;
      href = documentInputNotAvailable
        ? null
        : routes.getDocumentInputUrl(notificationGroup.eventParams.documentInput._id);
      description = t('documentInputCommentCreatedNotification');
    }

    return (
      <div
        className="NotificationsTab-notification flex w-full justify-between rounded-md border border-x-[5px] border-border-light"
        key={notificationGroup.notificationIds[0]}
      >
        <div className="grid grid-flow-col gap-[15px] p-content">
          <div className="flex items-center text-[25px]">{icon}</div>
          <div className="grid grid-flow-row gap-[5px]">
            <div className="flex flex-wrap">
              <span className="pr-content">{description}:</span>
              {!href && (
                <span className="pointer-events-none cursor-default text-foreground-secondary italic">{title}</span>
              )}
              {!!href && (
                <span className="line-clamp-1 text-foreground underline hovered:no-underline active:no-underline">
                  <a href={href}>{title}</a>
                </span>
              )}
            </div>
            <span className="text-(length:--oma-font-size-sm) text-foreground-secondary">
              {formatDate(notificationGroup.lastCreatedOn)}
            </span>
          </div>
        </div>
        <Tooltip title={t('remove')}>
          <Button
            variant="ghost"
            className="NotificationsTab-notificationRemoveButton h-full! rounded-l-none! p-(--oma-content-padding) hovered:bg-background-light!"
            onClick={() => onRemoveNotificationGroup(notificationGroup)}
          >
            <CloseIcon />
          </Button>
        </Tooltip>
      </div>
    );
  };

  const renderNotificationGroups = () => {
    return <div className="grid grid-flow-row gap-[15px]">{notificationGroups.map(renderNotificationGroup)}</div>;
  };

  const showEmptyState = !notificationGroups.length;

  return (
    <div>
      {!!loading && <Spinner />}

      {!loading && !!showEmptyState && (
        <EmptyState
          icon={<IconBell aria-label="bell" />}
          title={t('emptyStateTitle')}
          subtitle={t('emptyStateSubtitle')}
        />
      )}

      {!loading && !showEmptyState && (
        <div>
          <Button
            variant="outline"
            disabled={!notificationGroups.length}
            className="mb-page ml-auto flex!"
            onClick={onRemoveNotifications}
          >
            <CloseIcon />
            {t('removeAll')}
          </Button>
          {renderNotificationGroups()}
        </div>
      )}
    </div>
  );
}

NotificationsTab.propTypes = {
  loading: PropTypes.bool.isRequired,
  notificationGroups: PropTypes.arrayOf(notificationGroupShape).isRequired,
  onRemoveNotificationGroup: PropTypes.func.isRequired,
  onRemoveNotifications: PropTypes.func.isRequired
};

export default NotificationsTab;
