import React from 'react';
import type { ReactNode } from 'react';
import { Timeline } from '../timeline.tsx';
import type { TimelineItem } from '../timeline.tsx';
import Spinner from '../spinner.jsx';
import routes from '../../utils/routes.js';
import EmptyState from '../empty-state.tsx';
import { useTranslation } from 'react-i18next';
import { useDateFormat } from '../locale-context.jsx';
import HistoryIcon from '../icons/general/history-icon.jsx';
import { USER_ACTIVITY_TYPE } from '../../domain/constants.js';
import ItemEditedIcon from '../icons/user-activities/item-edited-icon.jsx';
import RoomJoinedIcon from '../icons/user-activities/room-joined-icon.jsx';
import RoomCreatedIcon from '../icons/user-activities/room-created-icon.jsx';
import DocumentCreatedIcon from '../icons/user-activities/document-created-icon.jsx';
import RoomMarkedFavoriteIcon from '../icons/user-activities/room-marked-favorite-icon.jsx';
import UserMarkedFavoriteIcon from '../icons/user-activities/user-marked-favorite-icon.jsx';
import DocumentMarkedFavoriteIcon from '../icons/user-activities/document-marked-favorite-icon.jsx';

type UserActivity = {
  type: string;
  timestamp: string;
  isDeprecated?: boolean;
  data: { _id: string; title?: string; name?: string; displayName?: string };
};

type ActivityItemParams = {
  type: string;
  icon: ReactNode;
  timestamp: string;
  description: string;
  title: string | undefined;
  href: string;
  isDeprecated: boolean | undefined;
};

type ActivitiesTabProps = {
  activities: UserActivity[];
  loading: boolean;
};

// Route helpers whose inferred parameter types are too narrow (their optional parts)
const getDocUrl = routes.getDocUrl as unknown as (args: { id: string }) => string;
const getRoomUrl = routes.getRoomUrl as unknown as (args: { id: string }) => string;

function ActivitiesTab({ activities, loading }: ActivitiesTabProps) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('activitiesTab');

  const getActivityItem = ({
    type,
    icon,
    timestamp,
    description,
    title,
    href,
    isDeprecated
  }: ActivityItemParams): TimelineItem => {
    let deprecatedTitle;
    if (isDeprecated) {
      switch (type) {
        case USER_ACTIVITY_TYPE.documentCreated:
        case USER_ACTIVITY_TYPE.documentUpdated:
        case USER_ACTIVITY_TYPE.documentMarkedFavorite:
          deprecatedTitle = t('common:documentNotAvailable');
          break;
        case USER_ACTIVITY_TYPE.roomCreated:
        case USER_ACTIVITY_TYPE.roomUpdated:
        case USER_ACTIVITY_TYPE.roomMarkedFavorite:
        case USER_ACTIVITY_TYPE.roomJoined:
          deprecatedTitle = t('common:roomNotAvailable');
          break;
        default:
          throw new Error(`Invalid activity type: ${type}`);
      }
    } else {
      deprecatedTitle = null;
    }

    return {
      label: (
        <span className="text-(length:--oma-font-size-sm) text-foreground-secondary">{formatDate(timestamp)}</span>
      ),
      dot: <div className="text-(length:--oma-font-size-xl) text-foreground">{icon}</div>,
      children: (
        <div className="truncate">
          <span className="mr-[5px]">{description}: </span>
          {!!isDeprecated && (
            <span className="pointer-events-none cursor-default text-foreground-secondary italic">
              {deprecatedTitle}
            </span>
          )}
          {!isDeprecated && (
            <span className="text-foreground underline hovered:no-underline active:no-underline">
              <a href={href}>{title}</a>
            </span>
          )}
        </div>
      )
    };
  };

  const getDocumentCreatedActivityItem = (activity: UserActivity) => {
    return getActivityItem({
      icon: <DocumentCreatedIcon />,
      type: activity.type,
      timestamp: activity.timestamp,
      description: t('documentCreatedActivity'),
      title: activity.data.title,
      href: getDocUrl({ id: activity.data._id }),
      isDeprecated: activity.isDeprecated
    });
  };

  const getDocumentUpdatedActivityItem = (activity: UserActivity) => {
    return getActivityItem({
      icon: <ItemEditedIcon />,
      type: activity.type,
      timestamp: activity.timestamp,
      description: t('documentUpdatedActivity'),
      title: activity.data.title,
      href: getDocUrl({ id: activity.data._id }),
      isDeprecated: activity.isDeprecated
    });
  };

  const getDocumentMarkedFavoriteActivityItem = (activity: UserActivity) => {
    return getActivityItem({
      icon: <DocumentMarkedFavoriteIcon />,
      type: activity.type,
      timestamp: activity.timestamp,
      description: t('documentMarkedFavoriteActivity'),
      title: activity.data.title,
      href: getDocUrl({ id: activity.data._id }),
      isDeprecated: activity.isDeprecated
    });
  };

  const getRoomCreatedActivityItem = (activity: UserActivity) => {
    return getActivityItem({
      icon: <RoomCreatedIcon />,
      type: activity.type,
      timestamp: activity.timestamp,
      description: t('roomCreatedActivity'),
      title: activity.data.name,
      href: getRoomUrl({ id: activity.data._id }),
      isDeprecated: activity.isDeprecated
    });
  };

  const getRoomUpdatedActivityItem = (activity: UserActivity) => {
    return getActivityItem({
      icon: <ItemEditedIcon />,
      type: activity.type,
      timestamp: activity.timestamp,
      description: t('roomUpdatedActivity'),
      title: activity.data.name,
      href: getRoomUrl({ id: activity.data._id }),
      isDeprecated: activity.isDeprecated
    });
  };

  const getRoomMarkedFavoriteActivityItem = (activity: UserActivity) => {
    return getActivityItem({
      icon: <RoomMarkedFavoriteIcon />,
      type: activity.type,
      timestamp: activity.timestamp,
      description: t('roomMarkedFavoriteActivity'),
      title: activity.data.name,
      href: getRoomUrl({ id: activity.data._id }),
      isDeprecated: activity.isDeprecated
    });
  };

  const getRoomJoinedActivityItem = (activity: UserActivity) => {
    return getActivityItem({
      icon: <RoomJoinedIcon />,
      type: activity.type,
      timestamp: activity.timestamp,
      description: t('roomJoinedActivity'),
      title: activity.data.name,
      href: getRoomUrl({ id: activity.data._id }),
      isDeprecated: activity.isDeprecated
    });
  };

  const getUserMarkedFavoriteActivityItem = (activity: UserActivity) => {
    return getActivityItem({
      icon: <UserMarkedFavoriteIcon />,
      type: activity.type,
      timestamp: activity.timestamp,
      description: t('userMarkedFavoriteActivity'),
      title: activity.data.displayName,
      href: routes.getUserProfileUrl(activity.data._id),
      isDeprecated: activity.isDeprecated
    });
  };

  const getActivityItemByType = (activity: UserActivity) => {
    switch (activity.type) {
      case USER_ACTIVITY_TYPE.documentCreated:
        return getDocumentCreatedActivityItem(activity);
      case USER_ACTIVITY_TYPE.documentUpdated:
        return getDocumentUpdatedActivityItem(activity);
      case USER_ACTIVITY_TYPE.documentMarkedFavorite:
        return getDocumentMarkedFavoriteActivityItem(activity);
      case USER_ACTIVITY_TYPE.roomCreated:
        return getRoomCreatedActivityItem(activity);
      case USER_ACTIVITY_TYPE.roomUpdated:
        return getRoomUpdatedActivityItem(activity);
      case USER_ACTIVITY_TYPE.roomMarkedFavorite:
        return getRoomMarkedFavoriteActivityItem(activity);
      case USER_ACTIVITY_TYPE.roomJoined:
        return getRoomJoinedActivityItem(activity);
      case USER_ACTIVITY_TYPE.userMarkedFavorite:
        return getUserMarkedFavoriteActivityItem(activity);
      default:
        return null;
    }
  };

  const timelineItems = activities.map(getActivityItemByType).filter((item): item is TimelineItem => !!item);

  const showEmptyState = !activities.length;

  return (
    <div>
      {!!loading && <Spinner />}

      {!loading && !!showEmptyState && (
        <EmptyState icon={<HistoryIcon />} title={t('emptyStateTitle')} subtitle={t('emptyStateSubtitle')} />
      )}

      {!loading && !showEmptyState && (
        <div className="phone:px-content phone:py-0">
          <Timeline mode="left" labelWidth="narrow" items={timelineItems} />
        </div>
      )}
    </div>
  );
}

export default ActivitiesTab;
