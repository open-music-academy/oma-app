import Markdown from '../markdown.tsx';
import { Tabs } from '../tabs.tsx';
import { Breadcrumb } from '../breadcrumb.tsx';
import EmptyState from '../empty-state.tsx';
import routes from '../../utils/routes.ts';
import Logger from '../../common/logger.ts';
import { useUser } from '../user-context.jsx';
import RoomMedia from '../room/room-media.jsx';
import { IconTextCaption, IconUsersGroup, IconUser } from '../icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import JsPageTemplate from '../page-template.jsx';
import RoomMembers from '../room/room-members.tsx';
import { useRequest } from '../request-context.js';
import JsFavoriteToggle from '../favorite-toggle.jsx';
import MessageBoard from '../room/message-board.jsx';
import RoomSettings from '../room/room-settings.jsx';
import RoomIcon from '../icons/general/room-icon.jsx';
import RoomDocuments from '../room/room-documents.jsx';
import WriteIcon from '../icons/general/write-icon.jsx';
import { handleApiError } from '../../ui/error-helper.ts';
import { FAVORITE_TYPE } from '../../domain/constants.ts';
import PrivateIcon from '../icons/general/private-icon.jsx';
import React, { Fragment, useMemo, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { confirmLeaveRoom } from '../confirmation-dialogs.jsx';
import IconSettings from '../icons/main-menu/settings-icon.jsx';
import RoomApiClient from '../../api-clients/room-api-client.ts';
import RoomDocumentInputs from '../room/room-document-inputs.jsx';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { RoomMediaContextProvider as JsRoomMediaContextProvider } from '../room-media-context.jsx';
import RoomExitedIcon from '../icons/user-activities/room-exited-icon.jsx';
import { isRoomInvitedCollaborator, isRoomOwner } from '../../utils/room-utils.ts';

const logger = new Logger(import.meta.url);

const VIEW_MODE = {
  owner: 'owner',
  collaboratingMember: 'collaborating-member',
  nonCollaboratingMember: 'non-collaborating-member'
};

const TAB_KEYS = {
  view: 'view',
  media: 'media',
  documentInputs: 'documentInputs',
  members: 'members',
  settings: 'settings'
};

// JavaScript modules whose inferred prop types are too narrow (their optional props)
const PageTemplate = JsPageTemplate as unknown as ComponentType<{ children: ReactNode }>;
const FavoriteToggle = JsFavoriteToggle as unknown as ComponentType<{
  type: string;
  id: string;
  showAsButton?: boolean;
}>;

const RoomMediaContextProvider = JsRoomMediaContextProvider as unknown as ComponentType<{
  context: unknown;
  children: ReactNode;
}>;

type RoomMember = { userId: string; displayName: string };

type RoomData = {
  _id: string;
  slug: string;
  name: string;
  overview?: string;
  ownedBy: string;
  owner: { displayName: string };
  isCollaborative: boolean;
  members: RoomMember[];
  documents: string[];
  messages: unknown[];
};

type RoomProps = {
  initialState: {
    room: RoomData;
    invitations: { _id: string; email: string; sentOn: string }[];
    documents: unknown[];
    roomMediaContext?: unknown;
  };
};

export default function Room({ initialState }: RoomProps) {
  const user = useUser() as { _id: string } | null;
  const request = useRequest();
  const { t } = useTranslation('room');
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);

  const initialTab = request.query.tab || TAB_KEYS.view;

  const [room, setRoom] = useState<RoomData>(initialState.room);
  const [membersCount, setMembersCount] = useState(initialState.room.members.length);
  const [invitationsCount, setInvitationsCount] = useState(initialState.invitations.length);

  const viewMode = useMemo(() => {
    if (isRoomOwner({ room, userId: user?._id })) {
      return VIEW_MODE.owner;
    }
    if (isRoomInvitedCollaborator({ room, userId: user?._id })) {
      return VIEW_MODE.collaboratingMember;
    }
    return VIEW_MODE.nonCollaboratingMember;
  }, [room, user]);

  const handleTabChange = (tab: string) => {
    history.replaceState(null, '', routes.getRoomUrl({ id: room._id, slug: room.slug, tab }));
  };

  const handleLeaveRoom = async () => {
    try {
      await roomApiClient.deleteRoomMember({ roomId: room._id, memberUserId: user?._id as string });
      window.location.href = routes.getDashboardUrl({ tab: 'rooms' });
    } catch (error) {
      handleApiError({ error, t, logger });
    }
  };

  const handleLeaveRoomClick = () => {
    confirmLeaveRoom(t, room.name, handleLeaveRoom);
  };

  const handleRoomSettingsChange = (updatedRoom: RoomData) => {
    if (room.slug !== updatedRoom.slug) {
      history.replaceState(null, '', routes.getRoomUrl({ id: room._id, slug: room.slug, tab: TAB_KEYS.settings }));
    }

    setRoom(updatedRoom);
  };

  const handleRoomMembersChange = (membersInfo: { membersCount: number; invitationsCount: number }) => {
    setMembersCount(membersInfo.membersCount);
    setInvitationsCount(membersInfo.invitationsCount);
  };

  const renderSubtitleLink = () => {
    const ownerProfileUrl = routes.getUserProfileUrl(room.ownedBy);

    return (
      <div>
        {t('common:by')}{' '}
        <a className="text-inherit underline hovered:no-underline active:no-underline" href={ownerProfileUrl}>
          {room.owner.displayName}
        </a>
      </div>
    );
  };

  const renderLeaveRoomLink = () => {
    return (
      <a
        className="grid auto-cols-max grid-flow-col items-center gap-control pl-control-wide"
        onClick={handleLeaveRoomClick}
      >
        <RoomExitedIcon />
        {t('cancelRoomMembership')}
      </a>
    );
  };

  const renderRoomOverview = () => {
    const showEmptyState = viewMode === VIEW_MODE.owner && !room.overview;

    if (showEmptyState) {
      return (
        <EmptyState
          icon={<WriteIcon />}
          title={t('overviewEmptyStateTitle')}
          subtitle={t('overviewEmptyStateSubtitle')}
        />
      );
    }

    return <Markdown className="mb-[50px]">{room.overview}</Markdown>;
  };

  const renderRoomView = () => {
    return (
      <Fragment>
        {renderRoomOverview()}
        <RoomDocuments
          roomId={room._id}
          initialRoomDocumentIds={initialState.room.documents}
          initialRoomDocuments={initialState.documents}
          canDeleteDocuments={viewMode === VIEW_MODE.owner}
          canPublishDocuments={viewMode === VIEW_MODE.owner}
          canManageDocuments={viewMode === VIEW_MODE.owner || viewMode === VIEW_MODE.collaboratingMember}
          canManageDraftDocuments={viewMode === VIEW_MODE.owner}
        />
        <MessageBoard
          roomId={room._id}
          initialMessages={initialState.room.messages}
          canManageMessages={viewMode === VIEW_MODE.owner}
        />
      </Fragment>
    );
  };

  const getMembersTabTitle = () => {
    const count = invitationsCount ? `${membersCount}/${membersCount + invitationsCount}` : membersCount;

    const text = room.isCollaborative ? `${t('common:collaborators')} (${count})` : `${t('common:members')} (${count})`;

    return text;
  };

  const tabItems = [
    {
      key: TAB_KEYS.view,
      icon: <RoomIcon />,
      label: t('roomViewTitle'),
      children: <div className="pt-[30px]">{renderRoomView()}</div>,
      isVisible: true
    },
    {
      key: TAB_KEYS.media,
      icon: <PrivateIcon />,
      label: t('roomMediaTitle'),
      children: (
        <div className="pt-[30px]">
          <RoomMedia roomId={room._id} />
        </div>
      ),
      isVisible: true
    },
    {
      key: TAB_KEYS.documentInputs,
      icon: <IconTextCaption />,
      label: t('roomDocumentInputsTitle'),
      children: (
        <div className="pt-[30px]">
          <RoomDocumentInputs roomId={room._id} />
        </div>
      ),
      isVisible: viewMode === VIEW_MODE.collaboratingMember || viewMode === VIEW_MODE.owner
    },
    {
      key: TAB_KEYS.members,
      icon: room.isCollaborative ? <IconUsersGroup /> : <IconUser />,
      label: getMembersTabTitle(),
      children: (
        <div className="pt-[30px]">
          <RoomMembers
            roomId={room._id}
            roomIsCollaborative={room.isCollaborative}
            initialRoomMembers={initialState.room.members}
            initialRoomInvitations={initialState.invitations}
            onChange={handleRoomMembersChange}
          />
        </div>
      ),
      isVisible: viewMode === VIEW_MODE.owner
    },
    {
      key: TAB_KEYS.settings,
      icon: <IconSettings />,
      label: t('common:settings'),
      children: (
        <div className="pt-[30px]">
          <RoomSettings room={room} onChange={handleRoomSettingsChange} />
        </div>
      ),
      isVisible: viewMode === VIEW_MODE.owner
    }
  ].filter(tab => !!tab.isVisible);

  return (
    <RoomMediaContextProvider context={initialState.roomMediaContext}>
      <PageTemplate>
        <div>
          <Breadcrumb
            className="pb-[calc(3*var(--oma-content-padding))] text-(length:--oma-font-size-sm) leading-[1.5714]"
            items={[
              {
                title: t('common:roomsBreadcrumbPart'),
                href: routes.getDashboardUrl({ tab: 'rooms' })
              },
              {
                title: room.name
              }
            ]}
          />
          <div className="flex justify-between pb-[5px] font-bold text-(length:--oma-heading-1-size)">
            <div>{room.name}</div>
            <div className="ml-control-wide">
              <FavoriteToggle type={FAVORITE_TYPE.room} id={room._id} showAsButton />
            </div>
          </div>
          <div className="flex justify-between text-(length:--oma-font-size-sm) text-foreground-secondary">
            {renderSubtitleLink()}
            {viewMode !== VIEW_MODE.owner && renderLeaveRoomLink()}
          </div>
          <Tabs
            type="line"
            size="middle"
            className="pt-[50px]"
            destroyInactiveTabPane
            defaultActiveKey={initialTab}
            onChange={handleTabChange}
            items={tabItems}
          />
        </div>
      </PageTemplate>
    </RoomMediaContextProvider>
  );
}
