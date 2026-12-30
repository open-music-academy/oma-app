import type { ReactNode } from 'react';
import type { ClientRoomInvitation, ClientRoomMember, PublicUser } from '../ui/client-types.ts';
import React from 'react';
import classNames from 'classnames';
import routes from '../utils/routes.ts';
import urlUtils from '../utils/url-utils.ts';
import { Avatar } from './avatar.tsx';
import { Card } from './card.tsx';
import { Tooltip } from './tooltip.tsx';
import DeleteButton from './delete-button.tsx';
import { useTranslation } from 'react-i18next';
import FavoriteToggle from './favorite-toggle.tsx';
import { useDateFormat } from './locale-context.tsx';
import { AVATAR_SIZE, FAVORITE_TYPE } from '../domain/constants.ts';
import { IconInfoCircle, IconMail } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

// `accounClosedOn` is a misspelling in the code below: it is never set (see there)
type CardUser = Partial<Omit<PublicUser, 'email'>> & { accounClosedOn?: undefined };

type UserCardProps = {
  favoriteUser?: { id: string; type: string; setOn: string; favoritedByCount?: number; data: PublicUser } | null;
  roomMember?: ClientRoomMember | null;
  roomInvitation?: (ClientRoomInvitation & { userId?: string; avatarUrl?: string }) | null;
  onToggleFavorite?: (userId: string, isFavorite: boolean) => void;
  onDeleteRoomMember?: () => void;
  onDeleteRoomInvitation?: () => void;
};

function UserCard({
  favoriteUser = null,
  roomMember = null,
  roomInvitation = null,
  onToggleFavorite = noop,
  onDeleteRoomMember = noop,
  onDeleteRoomInvitation = noop
}: UserCardProps) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('userCard');

  const accessibleUser: CardUser | null = favoriteUser?.data || roomMember;
  const userId = favoriteUser?.id || roomMember?.userId || roomInvitation?.userId;
  const userEmail = favoriteUser?.data?.email || roomMember?.email || roomInvitation?.email;
  const avatarUrl = favoriteUser?.data?.avatarUrl || roomMember?.avatarUrl || roomInvitation?.avatarUrl;

  const handleCardClick = () => {
    if (accessibleUser) {
      window.location.href = routes.getUserProfileUrl(userId!);
    }
  };

  const renderFavoriteAction = () => {
    return (
      <div key="favorite">
        <FavoriteToggle
          id={userId!}
          type={FAVORITE_TYPE.user}
          onToggle={(isFavorite: boolean) => onToggleFavorite(userId!, isFavorite)}
        />
      </div>
    );
  };

  const renderEmailAction = () => {
    return (
      <Tooltip title={t('sendEmailTo', { email: userEmail })} key="email">
        <a aria-label="Send email" href={`mailto:${encodeURIComponent(userEmail!)}`}>
          <IconMail />
        </a>
      </Tooltip>
    );
  };

  const renderInfoAction = (info: ReactNode) => {
    return (
      <Tooltip title={info} key="info">
        <div className="cursor-help">
          <IconInfoCircle aria-label="Info" />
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
      className="UserCard w-[241.25px] phone:max-w-[calc(100vw-2*var(--oma-page-padding))]"
      variant="tile"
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
          className="border border-border-light m-[0_auto]"
          src={avatarUrl || urlUtils.getGravatarUrl(undefined)}
        />
        <div className="truncate text-center font-bold">
          {accessibleUser?.displayName}
          {roomInvitation?.email}
        </div>
        <div className="line-clamp-3 text-center text-(length:--oma-font-size-sm)">
          {!!accessibleUser
            // Misspelled, so it is always undefined (a known bug, kept as it was)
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

export default UserCard;
