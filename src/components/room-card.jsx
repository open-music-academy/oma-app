import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import Markdown from './markdown.jsx';
import { Card } from './card.tsx';
import { Tooltip } from './tooltip.tsx';
import routes from '../utils/routes.js';
import { useTranslation } from 'react-i18next';
import FavoriteToggle from './favorite-toggle.jsx';
import { useDateFormat } from './locale-context.jsx';
import { FAVORITE_TYPE } from '../domain/constants.js';
import { useSetUser, useUser } from './user-context.jsx';
import RoomApiClient from '../api-clients/room-api-client.js';
import UserApiClient from '../api-clients/user-api-client.js';
import { useSessionAwareApiClient } from '../ui/api-helper.js';
import { favoriteRoomShape, roomInvitationBasicShape, roomShape } from '../ui/default-prop-types.js';
import { IconEyeOff, IconEye, IconInfoCircle, IconMail, IconUsersGroup, IconUser } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

function RoomCard({
  room = null,
  favoriteRoom = null,
  roomInvitation = null,
  onToggleFavorite = noop,
  useHidden = false
}) {
  const user = useUser();
  const setUser = useSetUser();
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('roomCard');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);
  const userApiClient = useSessionAwareApiClient(UserApiClient);

  const userAccessibleRoom = room || favoriteRoom?.data;
  const isDeletedRoom = !userAccessibleRoom && !roomInvitation?.room;
  const roomId = room?._id || favoriteRoom?.id || roomInvitation?.room?._id;
  const isHiddenRoom = useHidden && user.dashboardSettings.rooms.hiddenRooms.includes(roomId);

  const handleCardClick = () => {
    if (userAccessibleRoom) {
      window.location = routes.getRoomUrl({ id: roomId });
    }
  };

  const handleAcceptInvitationClick = async () => {
    await roomApiClient.confirmInvitation({ token: roomInvitation.token });
    window.location = routes.getRoomUrl({ id: roomId });
  };

  const handleHiddenRoomToggle = async () => {
    const updatedUser = isHiddenRoom
      ? await userApiClient.removeHiddenRoom({ roomId: room._id })
      : await userApiClient.addHiddenRoom({ roomId: room._id });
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

  const renderUserAction = (isCollaborative, tooltip) => {
    return (
      <Tooltip title={tooltip}>
        <div className="cursor-help">
          {isCollaborative ? <IconUsersGroup aria-label="team" /> : <IconUser aria-label="user" />}
        </div>
      </Tooltip>
    );
  };

  const renderInfoAction = tooltip => {
    return (
      <Tooltip title={tooltip}>
        <div className="cursor-help">
          <IconInfoCircle aria-label="info-circle" />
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
          onToggle={isFavorite => onToggleFavorite(roomId, isFavorite)}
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
          <IconMail aria-label="mail" />
        </div>
      </Tooltip>
    );
  }

  if (useHidden) {
    actions.push(
      <Tooltip title={isHiddenRoom ? t('showRoomTooltip') : t('hideRoomTooltip')}>
        <div onClick={handleHiddenRoomToggle}>
          {isHiddenRoom ? <IconEyeOff aria-label="eye-invisible" /> : <IconEye aria-label="eye" />}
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
      className="RoomCard w-[330px] phone:max-w-[calc(100vw-2*var(--oma-page-padding))] [&_[data-slot=card-actions]>*]:flex [&_[data-slot=card-actions]>*]:justify-center [&_[data-slot=card-body]]:p-content! [&_[data-slot=card-head]]:px-content! [&_[data-slot=card-head]]:py-0!"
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

RoomCard.propTypes = {
  room: roomShape,
  favoriteRoom: PropTypes.shape({
    id: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    setOn: PropTypes.string.isRequired,
    favoritedByCount: PropTypes.number,
    data: favoriteRoomShape
  }),
  roomInvitation: roomInvitationBasicShape,
  useHidden: PropTypes.bool,
  onToggleFavorite: PropTypes.func
};

export default RoomCard;
