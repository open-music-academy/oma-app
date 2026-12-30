import type { ReactNode } from 'react';
import type { ClientOwnRoomInvitation, ClientRoom } from '../ui/client-types.ts';
import React from 'react';
import classNames from 'classnames';
import Markdown from './markdown.tsx';
import { Card } from './card.tsx';
import { Tooltip } from './tooltip.tsx';
import routes from '../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import FavoriteToggle from './favorite-toggle.tsx';
import { useDateFormat } from './locale-context.tsx';
import { FAVORITE_TYPE } from '../domain/constants.ts';
import { useSetUser, useUser } from './user-context.tsx';
import RoomApiClient from '../api-clients/room-api-client.ts';
import UserApiClient from '../api-clients/user-api-client.ts';
import { useSessionAwareApiClient } from '../ui/api-helper.ts';
import { IconEyeOff, IconEye, IconInfoCircle, IconMail, IconUsersGroup, IconUser } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

type RoomCardProps = {
  room?: ClientRoom | null;
  favoriteRoom?: {
    id: string;
    type: string;
    setOn: string;
    favoritedByCount?: number;
    data?: ClientRoom | null;
  } | null;
  roomInvitation?: ClientOwnRoomInvitation | null;
  useHidden?: boolean;
  onToggleFavorite?: (roomId: string, isFavorite: boolean) => void;
};

function RoomCard({
  room = null,
  favoriteRoom = null,
  roomInvitation = null,
  onToggleFavorite = noop,
  useHidden = false
}: RoomCardProps) {
  const user = useUser();
  const setUser = useSetUser();
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('roomCard');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);
  const userApiClient = useSessionAwareApiClient(UserApiClient);

  const userAccessibleRoom = room || favoriteRoom?.data;
  const isDeletedRoom = !userAccessibleRoom && !roomInvitation?.room;
  const roomId = (room?._id || favoriteRoom?.id || roomInvitation?.room?._id)!;
  const isHiddenRoom = useHidden && user!.dashboardSettings!.rooms!.hiddenRooms!.includes(roomId);

  const handleCardClick = () => {
    if (userAccessibleRoom) {
      window.location.href = routes.getRoomUrl({ id: roomId });
    }
  };

  const handleAcceptInvitationClick = async () => {
    await roomApiClient.confirmInvitation({ token: roomInvitation!.token });
    window.location.href = routes.getRoomUrl({ id: roomId });
  };

  const handleHiddenRoomToggle = async () => {
    const updatedUser = isHiddenRoom
      ? await userApiClient.removeHiddenRoom({ roomId: room!._id })
      : await userApiClient.addHiddenRoom({ roomId: room!._id });
    setUser(updatedUser);
  };

  const renderTitle = () => {
    const roomName = room?.name || favoriteRoom?.data?.name || roomInvitation?.room?.name;
    const title = isDeletedRoom ? t('common:roomNotAvailable') : roomName;

    const classes = classNames(
      'truncate text-left text-(length:--oma-font-size) font-bold',
      isDeletedRoom && 'pointer-events-none italic',
      isDeletedRoom || !userAccessibleRoom ? 'cursor-default text-foreground-secondary' : 'cursor-pointer'
    );

    return (
      <div className={classes} onClick={handleCardClick}>
        {title}
      </div>
    );
  };

  const renderUserAction = (isCollaborative: boolean | undefined, tooltip: ReactNode) => {
    return (
      <Tooltip title={tooltip}>
        <div className="cursor-help">{isCollaborative ? <IconUsersGroup /> : <IconUser />}</div>
      </Tooltip>
    );
  };

  const renderInfoAction = (tooltip: ReactNode) => {
    return (
      <Tooltip title={tooltip}>
        <div className="cursor-help">
          <IconInfoCircle aria-label="Info" />
        </div>
      </Tooltip>
    );
  };

  const actions = [];

  if (userAccessibleRoom || isDeletedRoom) {
    actions.push(
      <div key="favorite">
        <FavoriteToggle
          id={roomId}
          type={FAVORITE_TYPE.room}
          onToggle={(isFavorite: boolean) => onToggleFavorite(roomId, isFavorite)}
        />
      </div>
    );
  }

  if (userAccessibleRoom) {
    const userAsMember = userAccessibleRoom.members?.find(member => member.userId === user?._id);
    const membersCount = userAccessibleRoom.members?.length || 0;

    actions.push(
      renderUserAction(
        userAccessibleRoom.isCollaborative,
        <div className="grid grid-flow-row">
          {!!userAccessibleRoom.isCollaborative && <div>{t('collaborativeRoom')}</div>}
          <div>{t('createdByUser', { user: userAccessibleRoom.owner?.displayName })}</div>
          <div>{!userAccessibleRoom.isCollaborative && t('hasCountMembers', { count: membersCount })}</div>
          <div>{!!userAccessibleRoom.isCollaborative && t('hasCountCollaborators', { count: membersCount })}</div>
        </div>
      )
    );

    actions.push(
      renderInfoAction(
        <div className="grid grid-flow-row">
          {!!favoriteRoom && <div>{t('common:favoritedByTooltip', { count: favoriteRoom.favoritedByCount })}</div>}
          <div>{t('createdOnDate', { date: formatDate(userAccessibleRoom.createdOn) })}</div>
          <div>{t('updatedOnDate', { date: formatDate(userAccessibleRoom.updatedOn) })}</div>
          {!!userAsMember && <div>{t('common:joinedOnDate', { date: formatDate(userAsMember.joinedOn) })}</div>}
        </div>
      )
    );
  }

  if (roomInvitation) {
    actions.push(
      renderUserAction(
        roomInvitation.room?.isCollaborative,
        <div className="grid grid-flow-row">
          {!!roomInvitation.room?.isCollaborative && <div>{t('collaborativeRoom')}</div>}
          <div>{t('createdByUser', { user: roomInvitation.room?.owner?.displayName })}</div>
        </div>
      )
    );

    actions.push(
      renderInfoAction(
        <div className="grid grid-flow-row">
          <div>{t('common:invitedOnDate', { date: formatDate(roomInvitation.sentOn) })}</div>
          <div>
            <Markdown>{t('invitationValidUntilDate', { date: formatDate(roomInvitation.expiresOn) })}</Markdown>
          </div>
        </div>
      )
    );

    actions.push(
      <Tooltip title={t('acceptRoomInvitation')}>
        <div onClick={handleAcceptInvitationClick}>
          <IconMail aria-label="Accept invitation" />
        </div>
      </Tooltip>
    );
  }

  if (useHidden) {
    actions.push(
      <Tooltip title={isHiddenRoom ? t('showRoomTooltip') : t('hideRoomTooltip')}>
        <div onClick={handleHiddenRoomToggle}>
          {isHiddenRoom ? <IconEyeOff aria-label="Show room" /> : <IconEye aria-label="Hide room" />}
        </div>
      </Tooltip>
    );
  }

  const contentClasses = classNames(
    'line-clamp-3 h-[70px]',
    isDeletedRoom && 'pointer-events-none italic',
    isDeletedRoom || !userAccessibleRoom ? 'cursor-default text-foreground-secondary' : 'cursor-pointer'
  );

  return (
    <Card
      className="RoomCard w-[330px] phone:max-w-[calc(100vw-2*var(--oma-page-padding))]"
      variant="tile"
      actions={actions}
      title={renderTitle()}
    >
      <div className={contentClasses} onClick={handleCardClick}>
        <div className="text-(length:--oma-font-size-sm)">
          <div className="line-clamp-3">
            {userAccessibleRoom?.shortDescription || roomInvitation?.room?.shortDescription}
          </div>
        </div>
      </div>
    </Card>
  );
}

export default RoomCard;
