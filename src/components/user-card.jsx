import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import routes from '../utils/routes.js';
import urlUtils from '../utils/url-utils.js';
import { Avatar } from './avatar.tsx';
import { Card } from './card.tsx';
import { Tooltip } from './tooltip.tsx';
import DeleteButton from './delete-button.jsx';
import { useTranslation } from 'react-i18next';
import FavoriteToggle from './favorite-toggle.jsx';
import { useDateFormat } from './locale-context.jsx';
import { AVATAR_SIZE, FAVORITE_TYPE } from '../domain/constants.js';
import { IconInfoCircle, IconMail } from './icons/icons.tsx';
import { favoriteUserShape, roomInvitationShape, roomMemberShape } from '../ui/default-prop-types.js';
import { noop } from '../utils/noop.ts';

function UserCard({
  favoriteUser = null,
  roomMember = null,
  roomInvitation = null,
  onToggleFavorite = noop,
  onDeleteRoomMember = noop,
  onDeleteRoomInvitation = noop
}) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('userCard');

  const accessibleUser = favoriteUser?.data || roomMember;
  const userId = favoriteUser?.id || roomMember?.userId || roomInvitation?.userId;
  const userEmail = favoriteUser?.data?.email || roomMember?.email || roomInvitation?.email;
  const avatarUrl = favoriteUser?.data?.avatarUrl || roomMember?.avatarUrl || roomInvitation?.avatarUrl;

  const handleCardClick = () => {
    if (accessibleUser) {
      window.location = routes.getUserProfileUrl(userId);
    }
  };

  const renderFavoriteAction = () => {
    return (
      <div key="favorite">
        <FavoriteToggle
          id={userId}
          type={FAVORITE_TYPE.user}
          onToggle={isFavorite => onToggleFavorite(userId, isFavorite)}
        />
      </div>
    );
  };

  const renderEmailAction = () => {
    return (
      <Tooltip title={t('sendEmailTo', { email: userEmail })} key="email">
        <a href={`mailto:${encodeURIComponent(userEmail)}`}>
          <IconMail aria-label="mail" />
        </a>
      </Tooltip>
    );
  };

  const renderInfoAction = info => {
    return (
      <Tooltip title={info} key="info">
        <div className="cursor-help">
          <IconInfoCircle aria-label="info-circle" />
        </div>
      </Tooltip>
    );
  };

  const actions = [];

  if (accessibleUser) {
    actions.push(renderFavoriteAction());
  }

  if (userEmail) {
    actions.push(renderEmailAction());
  }

  if (favoriteUser) {
    actions.push(renderInfoAction(t('common:favoritedByTooltip', { count: favoriteUser.favoritedByCount })));
  }

  if (roomMember) {
    actions.push(renderInfoAction(t('common:joinedOnDate', { date: formatDate(roomMember.joinedOn) })));

    actions.push(
      <Tooltip title={t('removeMember')} key="removeMember">
        <DeleteButton onClick={onDeleteRoomMember} />
      </Tooltip>
    );
  }

  if (roomInvitation) {
    actions.push(
      renderInfoAction(
        <div className="grid grid-flow-row">
          <div>{t('common:invitedOnDate', { date: formatDate(roomInvitation.sentOn) })}</div>
          <div>{t('invitationExpiresOnDate', { date: formatDate(roomInvitation.expiresOn) })}</div>
        </div>
      )
    );

    actions.push(
      <Tooltip title={t('revokeInvitation')} key="revokeInvitation">
        <DeleteButton onClick={onDeleteRoomInvitation} />
      </Tooltip>
    );
  }

  return (
    <Card
      className={classNames(
        'UserCard w-[241.25px] phone:max-w-[calc(100vw-2*var(--oma-page-padding))]',
        '[&_[data-slot=card-head]]:px-(--oma-content-padding)! [&_[data-slot=card-head]]:py-0!',
        '[&_[data-slot=card-body]]:p-(--oma-content-padding)!',
        '[&_[data-slot=card-actions]>*]:flex [&_[data-slot=card-actions]>*]:justify-center'
      )}
      actions={actions}
    >
      <div
        className={classNames(
          'grid h-[210px] grid-rows-[auto_auto_1fr] items-center gap-[5px] overflow-hidden',
          accessibleUser ? 'cursor-pointer' : 'cursor-default'
        )}
        onClick={handleCardClick}
      >
        <Avatar
          shape="circle"
          size={AVATAR_SIZE}
          className="border border-border-light m-[0_auto]!"
          src={avatarUrl || urlUtils.getGravatarUrl()}
        />
        <div className="truncate text-center font-bold">
          {accessibleUser?.displayName}
          {roomInvitation?.email}
        </div>
        <div className="line-clamp-3 text-center text-(length:--oma-font-size-sm)">
          {!!accessibleUser
            && !accessibleUser.accounClosedOn
            && (accessibleUser.shortDescription || accessibleUser.organization)}
          <div className="pointer-events-none cursor-default text-foreground-secondary italic">
            {!!accessibleUser?.accountClosedOn && t('common:accountClosed')}
            {!!roomInvitation && t('pendingInvitation')}
          </div>
        </div>
      </div>
    </Card>
  );
}

UserCard.propTypes = {
  favoriteUser: PropTypes.shape({
    id: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    setOn: PropTypes.string.isRequired,
    favoritedByCount: PropTypes.number,
    data: favoriteUserShape.isRequired
  }),
  roomMember: roomMemberShape,
  roomInvitation: roomInvitationShape,
  onToggleFavorite: PropTypes.func,
  onDeleteRoomMember: PropTypes.func,
  onDeleteRoomInvitation: PropTypes.func
};

export default UserCard;
