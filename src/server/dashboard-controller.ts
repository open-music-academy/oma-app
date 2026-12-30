import type { Request, Response, Router } from 'express';
import PageRenderer from './page-renderer.tsx';
import { PAGE_NAME } from '../domain/page-name.ts';
import UserService from '../services/user-service.ts';
import RoomService from '../services/room-service.ts';
import { DASHBOARD_TAB_KEY } from '../domain/constants.ts';
import DocumentService from '../services/document-service.ts';
import { validateQuery } from '../domain/validation-middleware.ts';
import NotificationService from '../services/notification-service.ts';
import DocumentInputService from '../services/document-input-service.ts';
import needsAuthentication from '../domain/needs-authentication-middleware.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { getDashboardPageQuerySchema } from '../domain/schemas/dashboard-schemas.ts';

class DashboardController {
  static dependencies = [
    UserService,
    RoomService,
    DocumentService,
    DocumentInputService,
    NotificationService,
    ClientDataMappingService,
    PageRenderer
  ];

  userService: UserService;
  roomService: RoomService;
  pageRenderer: PageRenderer;
  documentService: DocumentService;
  notificationService: NotificationService;
  documentInputService: DocumentInputService;
  clientDataMappingService: ClientDataMappingService;

  constructor(
    userService: UserService,
    roomService: RoomService,
    documentService: DocumentService,
    documentInputService: DocumentInputService,
    notificationService: NotificationService,
    clientDataMappingService: ClientDataMappingService,
    pageRenderer: PageRenderer
  ) {
    this.userService = userService;
    this.roomService = roomService;
    this.pageRenderer = pageRenderer;
    this.documentService = documentService;
    this.notificationService = notificationService;
    this.documentInputService = documentInputService;
    this.clientDataMappingService = clientDataMappingService;
  }

  async handleGetDashboardPage(req: Request, res: Response) {
    const user = req.user!;

    const initialTab = req.query.tab || DASHBOARD_TAB_KEY.activities;

    // The page gets the data of its initial tab, the rest is loaded later
    const initialState: Record<string, unknown> = {
      initialTab,
      rooms: [],
      favorites: [],
      documents: [],
      activities: [],
      documentInputs: [],
      roomInvitations: [],
      notificationGroups: [],
      allRoomMediaOverview: null
    };

    if (initialTab === DASHBOARD_TAB_KEY.activities) {
      const activities = await this.userService.getActivities({ userId: user._id });
      const mappedActivities = await this.clientDataMappingService.mapUserActivities(activities);
      initialState.activities = mappedActivities;
    } else if (initialTab === DASHBOARD_TAB_KEY.favorites) {
      const favorites = await this.userService.getFavorites({ user });
      const mappedFavorites = await this.clientDataMappingService.mapUserFavorites(favorites, user);
      initialState.favorites = mappedFavorites;
    } else if (initialTab === DASHBOARD_TAB_KEY.documents) {
      const documents = await this.documentService.getPublicNonArchivedDocumentsByContributingUser(user._id);
      const mappedDocuments = await this.clientDataMappingService.mapDocsOrRevisions(documents);
      initialState.documents = mappedDocuments;
    } else if (initialTab === DASHBOARD_TAB_KEY.rooms) {
      const rooms = await this.roomService.getRoomsOwnedOrJoinedByUser(user._id);
      const invitations = await this.roomService.getRoomInvitationsByEmail(user.email!);
      const mappedRooms = await Promise.all(
        rooms.map(room => this.clientDataMappingService.mapRoom({ room, viewingUser: user }))
      );
      const mappedInvitations = await Promise.all(
        invitations.map(invitation => this.clientDataMappingService.mapUserOwnRoomInvitations(invitation))
      );
      initialState.rooms = mappedRooms;
      initialState.roomInvitations = mappedInvitations;
    } else if (initialTab === DASHBOARD_TAB_KEY.documentInputs) {
      const documentInputs = await this.documentInputService.getAllDocumentInputsCreatedByUser(user._id);
      const documentIds = documentInputs.map(input => input.documentId);
      const documents2 = await this.documentService.getDocumentsMetadataByIds(documentIds);
      const mappedDocumentInputs = await this.clientDataMappingService.mapDocumentInputs({
        documentInputs,
        documents: documents2
      });
      initialState.documentInputs = mappedDocumentInputs;
    } else if (initialTab === DASHBOARD_TAB_KEY.notifications) {
      const notificationGroups = await this.notificationService.getNotificationGroups({ user });
      const mappedNotificationGroups = await this.clientDataMappingService.mapUserNotificationGroups(
        notificationGroups,
        user
      );
      initialState.notificationGroups = mappedNotificationGroups;
    } else if (initialTab === DASHBOARD_TAB_KEY.storage) {
      const allRoomMediaOverview = await this.roomService.getAllRoomMediaOverview({ user });
      const mappedAllRoomMediaOverview = await this.clientDataMappingService.mapAllRoomMediaOverview(
        allRoomMediaOverview,
        user
      );
      initialState.allRoomMediaOverview = mappedAllRoomMediaOverview;
    } else if (initialTab === DASHBOARD_TAB_KEY.settings) {
      // No data loading needed for settings tab
    } else {
      throw new Error(`Invalid dashboard tab key: '${initialTab}'`);
    }

    return this.pageRenderer.sendPage(req, res, PAGE_NAME.dashboard, initialState);
  }

  registerPages(router: Router) {
    router.get('/dashboard', needsAuthentication(), validateQuery(getDashboardPageQuerySchema), (req, res) =>
      this.handleGetDashboardPage(req, res)
    );
  }
}

export default DashboardController;
