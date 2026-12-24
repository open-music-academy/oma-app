import routes from '../../utils/routes.js';
import { useUser } from '../user-context.jsx';
import { useTranslation } from 'react-i18next';
import JsPageTemplate from '../page-template.jsx';
import UserRoleInfo from '../user-role-info.tsx';
import urlUtils from '../../utils/url-utils.js';
import RoomsTab from '../dashboard/rooms-tab.jsx';
import { useLocale } from '../locale-context.jsx';
import { Avatar } from '../avatar.tsx';
import { Badge } from '../badge.tsx';
import { Tabs } from '../tabs.tsx';
import { Tooltip } from '../tooltip.tsx';
import RoomIcon from '../icons/general/room-icon.jsx';
import JsStorageTab from '../dashboard/storage-tab.jsx';
import IconFile from '../icons/general/file-icon.jsx';
import { useSettings } from '../settings-context.js';
import SettingsTab from '../dashboard/settings-tab.jsx';
import HelpIcon from '../icons/main-menu/help-icon.jsx';
import FavoritesTab from '../dashboard/favorites-tab.jsx';
import DocumentsTab from '../dashboard/documents-tab.tsx';
import ActivitiesTab from '../dashboard/activities-tab.tsx';
import HistoryIcon from '../icons/general/history-icon.jsx';
import PrivateIcon from '../icons/general/private-icon.jsx';
import { IconHeart, IconTextCaption, IconBell } from '../icons/icons.tsx';
import { useDebouncedFetchingState } from '../../ui/hooks.js';
import IconSettings from '../icons/main-menu/settings-icon.jsx';
import React, { Fragment, useCallback, useState } from 'react';
import type { ComponentProps, ComponentType, ReactNode } from 'react';
import UserApiClient from '../../api-clients/user-api-client.js';
import RoomApiClient from '../../api-clients/room-api-client.js';
import NotificationsTab from '../dashboard/notifications-tab.jsx';
import { useSessionAwareApiClient } from '../../ui/api-helper.js';
import DocumentInputsTab from '../dashboard/document-inputs-tab.jsx';
import DocumentApiClient from '../../api-clients/document-api-client.js';
import NotificationsApiClient from '../../api-clients/notifications-api-client.js';
import DocumentInputApiClient from '../../api-clients/document-input-api-client.js';
import { useNotificationsCount, useSetNotificationsCount } from '../notification-context.jsx';
import { AVATAR_SIZE_BIG, DASHBOARD_TAB_KEY, ROOM_USER_ROLE } from '../../domain/constants.js';
import { pageSubtitleClassName, pageTitleClassName } from '../utility-classes.ts';

// JavaScript modules whose inferred types are too narrow (their optional props and arguments)
const PageTemplate = JsPageTemplate as unknown as ComponentType<{ contentHeader?: ReactNode; children: ReactNode }>;
const StorageTab = JsStorageTab as unknown as ComponentType<{
  loading: boolean;
  allRoomMediaOverview: unknown;
  onAllRoomMediaOverviewChange: (newStorage: unknown) => void;
}>;
const getDocUrl = routes.getDocUrl as unknown as (args: { id: string }) => string;

type NotificationGroup = { notificationIds: string[] };

type DashboardProps = {
  initialState: {
    initialTab: string;
    rooms: unknown[];
    favorites: unknown[];
    documents: ComponentProps<typeof DocumentsTab>['documents'];
    activities: ComponentProps<typeof ActivitiesTab>['activities'];
    documentInputs: unknown[];
    roomInvitations: unknown[];
    notificationGroups: NotificationGroup[];
    allRoomMediaOverview: unknown;
  };
};

type TabItemParams = {
  tabKey: string;
  icon: ReactNode;
  customLabel?: ReactNode;
  content: ReactNode;
};

function Dashboard({ initialState }: DashboardProps) {
  const user = useUser() as { _id: string; email: string; displayName: string; role: string };
  const settings = useSettings();
  const { uiLanguage } = useLocale();
  const { t } = useTranslation('dashboard');
  const notificationsCount = useNotificationsCount();
  const setNotificationsCount = useSetNotificationsCount();
  const userApiClient = useSessionAwareApiClient(UserApiClient);
  const roomApiClient = useSessionAwareApiClient(RoomApiClient);
  const documentApiClient = useSessionAwareApiClient(DocumentApiClient);
  const notificationsApiClient = useSessionAwareApiClient(NotificationsApiClient);
  const documentInputApiClient = useSessionAwareApiClient(DocumentInputApiClient);

  const gravatarUrl = urlUtils.getGravatarUrl(user.email);

  const [rooms, setRooms] = useState(initialState.rooms);
  const [favorites, setFavorites] = useState(initialState.favorites);
  const [documents, setDocuments] = useState(initialState.documents);
  const [activities, setActivities] = useState(initialState.activities);
  const [documentInputs, setDocumentInputs] = useState(initialState.documentInputs);
  const [roomInvitations, setRoomInvitations] = useState(initialState.roomInvitations);
  const [notificationGroups, setNotificationGroups] = useState(initialState.notificationGroups);
  const [allRoomMediaOverview, setAllRoomMediaOverview] = useState(initialState.allRoomMediaOverview);

  const [fetchingDocuments, setFetchingDocuments] = useDebouncedFetchingState(false);
  const [fetchingFavorites, setFetchingFavorites] = useDebouncedFetchingState(false);
  const [fetchingActivities, setFetchingActivities] = useDebouncedFetchingState(false);
  const [fetchingDocumentInputs, setFetchingDocumentInputs] = useDebouncedFetchingState(false);
  const [fetchingNotificationGroups, setFetchingNotificationGroups] = useDebouncedFetchingState(false);
  const [fetchingRoomsAndInvitations, setFetchingRoomsAndInvitations] = useDebouncedFetchingState(false);
  const [fetchingAllRoomMediaOverview, setFetchingAllRoomMediaOverview] = useDebouncedFetchingState(false);

  const fetchActivities = useCallback(async () => {
    try {
      setFetchingActivities(true);
      const response = await userApiClient.getActivities();
      setActivities(response.activities);
    } finally {
      setFetchingActivities(false);
    }
  }, [setFetchingActivities, userApiClient]);

  const fetchNotifications = useCallback(async () => {
    try {
      setFetchingNotificationGroups(true);
      const response = await notificationsApiClient.getNotificationGroups();
      setNotificationGroups(response.notificationGroups);
    } finally {
      setFetchingNotificationGroups(false);
    }
  }, [setFetchingNotificationGroups, notificationsApiClient]);

  const fetchFavorites = useCallback(async () => {
    try {
      setFetchingFavorites(true);
      const response = await userApiClient.getFavorites();
      setFavorites(response.favorites);
    } finally {
      setFetchingFavorites(false);
    }
  }, [setFetchingFavorites, userApiClient]);

  const fetchDocuments = useCallback(async () => {
    try {
      setFetchingDocuments(true);
      const documentApiClientResponse = await documentApiClient.getPublicNonArchivedDocumentsByContributingUser({
        userId: user._id
      });
      setDocuments(documentApiClientResponse.documents);
    } finally {
      setFetchingDocuments(false);
    }
  }, [user._id, setFetchingDocuments, documentApiClient]);

  const fetchRooms = useCallback(async () => {
    try {
      setFetchingRoomsAndInvitations(true);
      const roomsResponse = await roomApiClient.getRooms({ userRole: ROOM_USER_ROLE.ownerOrMember });
      const roomInvitationsResponse = await roomApiClient.getRoomInvitations();
      setRooms(roomsResponse.rooms);
      setRoomInvitations(roomInvitationsResponse.invitations);
    } finally {
      setFetchingRoomsAndInvitations(false);
    }
  }, [setFetchingRoomsAndInvitations, roomApiClient]);

  const fetchRoomMediaOverview = useCallback(async () => {
    try {
      setFetchingAllRoomMediaOverview(true);
      const overview = await roomApiClient.getAllRoomMediaOverview();
      setAllRoomMediaOverview(overview);
    } finally {
      setFetchingAllRoomMediaOverview(false);
    }
  }, [setFetchingAllRoomMediaOverview, roomApiClient]);

  const fetchDocumentInputs = useCallback(async () => {
    try {
      setFetchingDocumentInputs(true);
      const documentInputApiClientResponse = await documentInputApiClient.getAllDocumentInputsCreatedByUser(user._id);
      setDocumentInputs(documentInputApiClientResponse.documentInputs);
    } finally {
      setFetchingDocumentInputs(false);
    }
  }, [user._id, setFetchingDocumentInputs, documentInputApiClient]);

  const handleTabChange = async (tab: string) => {
    switch (tab) {
      case DASHBOARD_TAB_KEY.activities:
        await fetchActivities();
        break;
      case DASHBOARD_TAB_KEY.favorites:
        await fetchFavorites();
        break;
      case DASHBOARD_TAB_KEY.documents:
        await fetchDocuments();
        break;
      case DASHBOARD_TAB_KEY.rooms:
        await fetchRooms();
        break;
      case DASHBOARD_TAB_KEY.documentInputs:
        await fetchDocumentInputs();
        break;
      case DASHBOARD_TAB_KEY.notifications:
        await fetchNotifications();
        break;
      case DASHBOARD_TAB_KEY.storage:
        await fetchRoomMediaOverview();
        break;
      case DASHBOARD_TAB_KEY.settings:
        break;
      default:
        throw new Error(`Invalid dashboard tab key: '${tab}'`);
    }

    history.replaceState(null, '', routes.getDashboardUrl({ tab }));
  };

  const handleRemoveNotificationGroup = async (notificationGroup: NotificationGroup) => {
    const response = await notificationsApiClient.removeNotifications(notificationGroup.notificationIds);
    setNotificationGroups(response.notificationGroups);
    setNotificationsCount(response.notificationGroups.length);
  };

  const handleRemoveNotifications = async () => {
    const notificationIds = notificationGroups.map(group => group.notificationIds).flat();
    const response = await notificationsApiClient.removeNotifications(notificationIds);
    setNotificationGroups(response.notificationGroups);
    setNotificationsCount(response.notificationGroups.length);
  };

  const handleAllRoomMediaOverviewChange = (newStorage: unknown) => {
    setAllRoomMediaOverview(newStorage);
  };

  const handleDeleteDocumentInput = async (documentInput: { _id: string }) => {
    await documentInputApiClient.hardDeleteDocumentInput(documentInput._id);
    fetchDocumentInputs();
  };

  const createTabItem = ({ tabKey, icon, customLabel, content }: TabItemParams) => {
    const helpDocumentId = settings.dashboardHelpLinks?.[tabKey]?.[uiLanguage]?.documentId;
    const helpUrl = helpDocumentId ? getDocUrl({ id: helpDocumentId }) : null;

    return {
      key: tabKey,
      icon,
      label: customLabel || t(`common:dashboardTab_${tabKey}`),
      children: (
        <div>
          <div className="grid h-5 grid-flow-col [justify-content:end] gap-[7px] text-(length:--oma-font-size-sm)">
            {!!helpUrl && (
              <Fragment>
                <HelpIcon />
                <a href={helpUrl}>{t('tabsHelpLinkText')}</a>
              </Fragment>
            )}
          </div>
          <div className="pt-[30px]">{content}</div>
        </div>
      )
    };
  };

  const items = [
    createTabItem({
      tabKey: DASHBOARD_TAB_KEY.activities,
      icon: <HistoryIcon />,
      content: <ActivitiesTab activities={activities} loading={fetchingActivities} />
    }),
    createTabItem({
      tabKey: DASHBOARD_TAB_KEY.favorites,
      icon: <IconHeart />,
      content: <FavoritesTab favorites={favorites} loading={fetchingFavorites} />
    }),
    createTabItem({
      tabKey: DASHBOARD_TAB_KEY.rooms,
      icon: <RoomIcon />,
      content: <RoomsTab rooms={rooms} roomInvitations={roomInvitations} loading={fetchingRoomsAndInvitations} />
    }),
    createTabItem({
      tabKey: DASHBOARD_TAB_KEY.documents,
      icon: <IconFile />,
      content: <DocumentsTab documents={documents} loading={fetchingDocuments} />
    }),
    createTabItem({
      tabKey: DASHBOARD_TAB_KEY.documentInputs,
      icon: <IconTextCaption />,
      content: (
        <DocumentInputsTab
          documentInputs={documentInputs}
          loading={fetchingDocumentInputs}
          onDeleteDocumentInput={handleDeleteDocumentInput}
        />
      )
    }),
    createTabItem({
      tabKey: DASHBOARD_TAB_KEY.notifications,
      icon: <IconBell />,
      customLabel: (
        <Tooltip title={notificationsCount ? t('common:notificationsTooltip', { count: notificationsCount }) : null}>
          <Badge dot offset={[5, 0]} count={notificationsCount}>
            <div>{t(`common:dashboardTab_${DASHBOARD_TAB_KEY.notifications}`)}</div>
          </Badge>
        </Tooltip>
      ),
      content: (
        <NotificationsTab
          loading={fetchingNotificationGroups}
          notificationGroups={notificationGroups}
          onRemoveNotificationGroup={handleRemoveNotificationGroup}
          onRemoveNotifications={handleRemoveNotifications}
        />
      )
    }),
    createTabItem({
      tabKey: DASHBOARD_TAB_KEY.storage,
      icon: <PrivateIcon />,
      content: (
        <StorageTab
          loading={fetchingAllRoomMediaOverview}
          allRoomMediaOverview={allRoomMediaOverview}
          onAllRoomMediaOverviewChange={handleAllRoomMediaOverviewChange}
        />
      )
    }),
    createTabItem({
      tabKey: DASHBOARD_TAB_KEY.settings,
      icon: <IconSettings />,
      content: <SettingsTab />
    })
  ];

  return (
    <PageTemplate
      contentHeader={
        <div className="absolute left-0 z-(--oma-z-background) h-[140px] w-full bg-primary [background-image:url(./images/homepage-hero-right.svg),url(./images/homepage-hero-left.svg)] [background-position:right_top,left_top] bg-no-repeat" />
      }
    >
      <div className="mt-[75px]">
        <section className="grid grid-flow-col [align-items:start] [justify-content:start] gap-5 phone:grid-flow-row phone:items-center phone:justify-center phone:justify-items-center phone:gap-2.5">
          <div className="rounded-[50%] bg-white p-2.5">
            <Avatar
              className="border border-border-light"
              shape="circle"
              size={AVATAR_SIZE_BIG}
              src={gravatarUrl}
              alt={user.displayName}
            />
          </div>
          <div className="mt-[55px] text-(length:--oma-font-size-sm) text-foreground-secondary phone:mt-0 phone:grid phone:grid-flow-row phone:justify-items-center">
            <div className={pageTitleClassName}>{user.displayName}</div>
            <div className={pageSubtitleClassName}>
              <div>
                {t('rolePrefix')} {t(`common:role_${user.role}`)}
              </div>
              <UserRoleInfo />
            </div>
          </div>
        </section>
        <Tabs
          type="line"
          size="middle"
          items={items}
          className="pt-[50px]"
          destroyInactiveTabPane
          onChange={handleTabChange}
          defaultActiveKey={initialState.initialTab}
        />
      </div>
    </PageTemplate>
  );
}

export default Dashboard;
