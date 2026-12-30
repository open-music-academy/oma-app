import type { IdentityProvider } from '../bootstrap/server-config.ts';
import type { DbBatch } from '../stores/batch-store.ts';
import type { DocumentRating } from '../stores/document-rating-store.ts';
import type { DocumentExtendedMetadata, DocumentMetadata } from '../stores/document-store.ts';
import type { MediaLibraryItemWithoutSearchTokens } from '../stores/media-library-item-store.ts';
import type { MediaTrashItem } from '../stores/media-trash-item-store.ts';
import type { RoomInvitationMetadata } from '../stores/room-invitation-store.ts';
import type { DbTask, DbTaskAttempt } from '../stores/task-store.ts';
import type { BatchType, EventType, TaskType } from '../domain/constants.ts';
import type { Permission } from '../domain/permissions.ts';
import type { DbDocumentCategory } from '../domain/schemas/document-category-schemas.ts';
import type { DbDocumentComment } from '../domain/schemas/document-comment-schemas.ts';
import type { DbDocumentInput, DbDocumentInputComment } from '../domain/schemas/document-input-schemas.ts';
import type { DbDocument, DbDocumentRevision, DbDocumentSection } from '../domain/schemas/document-schemas.ts';
import type { DbExternalAccount } from '../domain/schemas/external-account-schemas.ts';
import type { DbRoomMediaItem } from '../domain/schemas/room-media-item-schemas.ts';
import type { DbRoom, DbRoomInvitation, DbRoomMessage } from '../domain/schemas/room-schemas.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { MediaLibraryItemUsage } from './media-library-service.ts';
import type RoomService from './room-service.ts';
import type { FavoriteWithData, UserActivity } from './user-service.ts';
import type { NotificationGroup } from '../utils/notification-utils.ts';
import type { getPrivateStorageOverview } from '../utils/storage-utils.ts';
import uniqueId from '../utils/unique-id.ts';
import urlUtils from '../utils/url-utils.ts';
import cloneDeep from '../utils/clone-deep.ts';
import UserStore from '../stores/user-store.ts';
import RoomStore from '../stores/room-store.ts';
import DocumentStore from '../stores/document-store.ts';
import ServerConfig from '../bootstrap/server-config.ts';
import { ensureIsUnique } from '../utils/array-utils.ts';
import PluginRegistry from '../plugins/plugin-registry.ts';
import { getResourceType } from '../utils/resource-utils.ts';
import StoragePlanStore from '../stores/storage-plan-store.ts';
import DocumentInputStore from '../stores/document-input-store.ts';
import { getAccessibleUrl, getPortableUrl } from '../utils/source-utils.ts';
import permissions, { getUserPermissions, hasUserPermission } from '../domain/permissions.ts';
import { BATCH_TYPE, SEARCH_RESOURCE_TYPE, EVENT_TYPE, FAVORITE_TYPE, TASK_TYPE } from '../domain/constants.ts';
import {
  extractUserIdsFromDocsOrRevisions,
  extractUserIdsFromMediaLibraryItems,
  extractUserIdsFromMediaTrashItems,
  extractUserIdsFromRoomMediaItems
} from '../domain/data-extractors.ts';

type PrivateStorageOverview = Awaited<ReturnType<typeof getPrivateStorageOverview>>;
type SingleRoomMediaOverview = Awaited<ReturnType<RoomService['getSingleRoomMediaOverview']>>;

type ProposedSection = Omit<DbDocumentSection, 'revision'> & { revision: null };

// The parameters depend on the type of the event
type NotificationParams = { documentId?: string; documentInputId?: string; roomId?: string | null };

type UserMap = Map<string, DbUser>;

type BatchWithTasks = DbBatch & { tasks?: DbTask[]; progress?: number };

/** A document, a revision, or a projection of one of them */
type DocOrRevision = Partial<Omit<DbDocument, '_id'>> | Partial<Omit<DbDocumentRevision, '_id'>>;

/** Another user as a client sees them; the e-mail address only if the viewing user may manage users */
export type ClientUser = {
  _id: string;
  displayName: string;
  email?: string | null;
};

/**
 * The client gets dates as ISO strings and users instead of their IDs. A user is only missing where the data has no ID:
 * looking up the users throws an error for an ID that doesn't exist.
 */
type MappedProperty<Key, Value> = Value extends Date
  ? string
  : Key extends 'createdBy' | 'updatedBy' | 'deletedBy'
    ? ClientUser | Extract<Value, null | undefined>
    : Value;

export type Mapped<T> = { [Key in keyof T]: MappedProperty<Key, T[Key]> };

export type ClientDocumentSection = Mapped<DbDocumentSection>;

export type ClientDocOrRevision<T> = {
  [Key in keyof T]: Key extends 'contributors'
    ? ClientUser[]
    : Key extends 'sections'
      ? ClientDocumentSection[]
      : Key extends 'publicContext'
        ? (Omit<NonNullable<T[Key]>, 'allowedEditors'> & { allowedEditors: ClientUser[] }) | Extract<T[Key], null>
        : MappedProperty<Key, T[Key]>;
};

type ClientDocumentCategory = Mapped<Omit<DbDocumentCategory, 'cdnResources'>> & {
  documents?: { _id: string; slug: string | undefined; title: string }[];
};

type ClientRoomMember = {
  userId: string;
  joinedOn: string | null;
  displayName: string;
  shortDescription: string;
  organization: string;
  avatarUrl: string;
  email?: string;
};

type ClientDocumentInputComment = Mapped<DbDocumentInputComment>;

type ClientSectionInput = Omit<NonNullable<DbDocumentInput['sections']>[string], 'comments'> & {
  comments: ClientDocumentInputComment[];
};

export type ClientMediaItem<T> = Mapped<Omit<T, 'originalItem'>> & {
  portableUrl: string;
  originalItem?: ClientMediaItem<MediaLibraryItemWithoutSearchTokens>;
};

class ClientDataMappingService {
  static dependencies = [
    ServerConfig,
    UserStore,
    StoragePlanStore,
    RoomStore,
    DocumentStore,
    DocumentInputStore,
    PluginRegistry
  ];

  serverConfig: ServerConfig;
  userStore: UserStore;
  storagePlanStore: StoragePlanStore;
  roomStore: RoomStore;
  documentStore: DocumentStore;
  documentInputStore: DocumentInputStore;
  pluginRegistry: PluginRegistry;

  constructor(
    serverConfig: ServerConfig,
    userStore: UserStore,
    storagePlanStore: StoragePlanStore,
    roomStore: RoomStore,
    documentStore: DocumentStore,
    documentInputStore: DocumentInputStore,
    pluginRegistry: PluginRegistry
  ) {
    this.serverConfig = serverConfig;
    this.userStore = userStore;
    this.storagePlanStore = storagePlanStore;
    this.roomStore = roomStore;
    this.documentStore = documentStore;
    this.documentInputStore = documentInputStore;
    this.pluginRegistry = pluginRegistry;
  }

  mapWebsitePublicUser({
    viewedUser,
    viewingUser
  }: {
    viewedUser: DbUser | null | undefined;
    viewingUser: DbUser | null | undefined;
  }) {
    if (!viewedUser) {
      return null;
    }

    const mappedViewedUser: {
      _id: string;
      displayName: string;
      organization: string;
      profileOverview: string;
      shortDescription: string;
      avatarUrl: string;
      allowContactRequestEmails: boolean;
      accountClosedOn: string | null;
      email?: string | null;
    } = {
      _id: viewedUser._id,
      displayName: viewedUser.displayName,
      organization: viewedUser.organization,
      profileOverview: viewedUser.profileOverview,
      shortDescription: viewedUser.shortDescription,
      avatarUrl: urlUtils.getGravatarUrl(viewedUser.accountClosedOn ? null : viewedUser.email),
      allowContactRequestEmails: viewedUser.allowContactRequestEmails,
      accountClosedOn: viewedUser.accountClosedOn ? viewedUser.accountClosedOn.toISOString() : null
    };

    if (hasUserPermission(viewingUser, permissions.MANAGE_USERS)) {
      mappedViewedUser.email = viewedUser.email;
    }

    return mappedViewedUser;
  }

  mapWebsiteUser(user: DbUser | null | undefined) {
    if (!user) {
      return null;
    }

    return {
      _id: user._id,
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      organization: user.organization,
      profileOverview: user.profileOverview,
      shortDescription: user.shortDescription,
      favorites: user.favorites.map(favorite => ({
        ...favorite,
        setOn: favorite.setOn.toISOString()
      })),
      dashboardSettings: user.dashboardSettings,
      emailNotificationFrequency: user.emailNotificationFrequency,
      allowContactRequestEmails: user.allowContactRequestEmails
    };
  }

  mapUserForAdminArea(user: DbUser) {
    return {
      ...user,
      expiresOn: user.expiresOn ? user.expiresOn.toISOString() : user.expiresOn,
      accountLockedOn: user.accountLockedOn ? user.accountLockedOn.toISOString() : user.accountLockedOn,
      accountClosedOn: user.accountClosedOn ? user.accountClosedOn.toISOString() : user.accountClosedOn,
      lastLoggedInOn: user.lastLoggedInOn ? user.lastLoggedInOn.toISOString() : user.lastLoggedInOn,
      storage: {
        ...user!.storage,
        reminders: user.storage.reminders.map(reminder => ({
          ...reminder,
          timestamp: reminder.timestamp.toISOString()
        }))
      },
      favorites: user.favorites.map(favorite => ({
        ...favorite,
        setOn: favorite.setOn.toISOString()
      }))
    };
  }

  mapUsersForAdminArea(users: DbUser[]) {
    return users.map(this.mapUserForAdminArea);
  }

  mapExternalAccountForAdminArea(externalAccount: DbExternalAccount) {
    return externalAccount;
  }

  mapExternalAccountsForAdminArea(externalAccounts: DbExternalAccount[]) {
    return externalAccounts.map(this.mapExternalAccountForAdminArea);
  }

  createProposedSections(docOrRevision: { sections: DbDocumentSection[] }, targetRoomId: string | null) {
    return docOrRevision.sections.reduce<ProposedSection[]>((proposedSections, section) => {
      if (!this._isDeletedSection(section)) {
        const plugin = this.pluginRegistry.getRegisteredPlugin(section.type);
        const redactedContent = plugin?.info.redactContent?.(section.content, targetRoomId) || null;
        if (redactedContent) {
          proposedSections.push({
            ...section,
            key: uniqueId.create(),
            revision: null,
            content: redactedContent
          });
        }
      }

      return proposedSections;
    }, []);
  }

  async mapDocOrRevision<T extends DocOrRevision>(docOrRevision: T, user: DbUser | null | undefined) {
    const grantedPermissions = getUserPermissions(user);
    const userMap = await this._getUserMapForDocsOrRevisions([docOrRevision]);

    return this._mapDocOrRevision(docOrRevision, userMap, grantedPermissions);
  }

  async mapDocsOrRevisions<T extends DocOrRevision>(docsOrRevisions: (T | null | undefined)[], user?: DbUser | null) {
    const grantedPermissions = getUserPermissions(user);
    const userMap = await this._getUserMapForDocsOrRevisions(docsOrRevisions.filter((x): x is T => !!x));

    return docsOrRevisions.map(docOrRevision => {
      return docOrRevision ? this._mapDocOrRevision(docOrRevision, userMap, grantedPermissions) : docOrRevision;
    });
  }

  mapSearchableResults({
    documents,
    documentRatings,
    mediaLibraryItems
  }: {
    documents: (DocumentExtendedMetadata & { relevance: number })[];
    documentRatings: Omit<DocumentRating, '_id'>[];
    mediaLibraryItems: (MediaLibraryItemWithoutSearchTokens & { relevance: number })[];
  }) {
    const mappedDocuments = documents.map(document => {
      const documentRating = documentRatings.find(rating => rating.documentId === document._id);

      if (!documentRating) {
        throw new Error(`Document rating missing for document with _id ${document._id}.`);
      }

      return {
        _id: document._id,
        tags: document.tags,
        slug: document.slug,
        title: document.title,
        searchResourceType: SEARCH_RESOURCE_TYPE.document,
        relevance: document.relevance,
        shortDescription: document.shortDescription,
        createdOn: document.createdOn.toISOString(),
        updatedOn: document.updatedOn.toISOString(),
        rating: {
          ratingsCount: documentRating.ratingsCount,
          ratingsCountPerValue: documentRating.ratingsCountPerValue,
          averageRatingValue: documentRating.averageRatingValue
        },
        verified: !!document.publicContext?.verified
      };
    });

    const mappedMediaLibraryItems = mediaLibraryItems.map(mediaLibraryItem => {
      const resourceType = getResourceType(mediaLibraryItem.url);

      return {
        _id: mediaLibraryItem._id,
        tags: mediaLibraryItem.tags,
        slug: null,
        title: urlUtils.getFileName(mediaLibraryItem.url),
        searchResourceType: resourceType,
        relevance: mediaLibraryItem.relevance,
        shortDescription: mediaLibraryItem.shortDescription,
        createdOn: mediaLibraryItem.createdOn.toISOString(),
        updatedOn: mediaLibraryItem.updatedOn.toISOString(),
        rating: null,
        verified: false
      };
    });

    return [...mappedDocuments, ...mappedMediaLibraryItems];
  }

  async mapMediaLibraryItem(mediaLibraryItem: MediaLibraryItemWithoutSearchTokens, user: DbUser | null | undefined) {
    const grantedPermissions = getUserPermissions(user);
    const userMap = await this._getUserMapForMediaLibraryItems([mediaLibraryItem]);

    return this._mapMediaLibraryItem(mediaLibraryItem, userMap, grantedPermissions);
  }

  async mapMediaLibraryItems(
    mediaLibraryItems: MediaLibraryItemWithoutSearchTokens[],
    user: DbUser | null | undefined
  ) {
    const grantedPermissions = getUserPermissions(user);
    const userMap = await this._getUserMapForMediaLibraryItems(mediaLibraryItems.filter(x => !!x));

    return mediaLibraryItems.map(mediaLibraryItem => {
      return mediaLibraryItem
        ? this._mapMediaLibraryItem(mediaLibraryItem, userMap, grantedPermissions)
        : mediaLibraryItem;
    });
  }

  async mapMediaTrashItems(mediaTrashItems: MediaTrashItem[], user: DbUser | null | undefined) {
    const grantedPermissions = getUserPermissions(user);
    const userMap = await this._getUserMapForMediaTrashItems(mediaTrashItems.filter(x => !!x));

    return mediaTrashItems.map(mediaTrashItem => {
      return mediaTrashItem ? this._mapMediaTrashItem(mediaTrashItem, userMap, grantedPermissions) : mediaTrashItem;
    });
  }

  mapMediaLibraryItemUsage(mediaLibraryItemUsage: MediaLibraryItemUsage, viewingUser: DbUser | null | undefined) {
    const grantedPermissions = getUserPermissions(viewingUser);
    return {
      ...mediaLibraryItemUsage,
      publicUsage: {
        ...mediaLibraryItemUsage.publicUsage,
        users: mediaLibraryItemUsage.publicUsage.users.map(user => this._mapOtherUser({ user, grantedPermissions }))
      }
    };
  }

  async mapSingleRoomMediaOverview(singleRoomMediaOverview: SingleRoomMediaOverview, user: DbUser | null | undefined) {
    const grantedPermissions = getUserPermissions(user);
    const mappedSingleRoomMediaOverview = cloneDeep(singleRoomMediaOverview);

    const { roomMediaItems } = mappedSingleRoomMediaOverview.roomStorage!;
    const userMap = await this._getUserMapForRoomMediaItems(roomMediaItems.filter(x => !!x));

    const mappedRoomMediaItems = roomMediaItems.map(roomMediaItem =>
      this._mapRoomMediaItem(roomMediaItem, userMap, grantedPermissions)
    );
    const roomStorage = { ...mappedSingleRoomMediaOverview.roomStorage!, roomMediaItems: mappedRoomMediaItems };
    return Object.assign(mappedSingleRoomMediaOverview as Omit<SingleRoomMediaOverview, 'roomStorage'>, {
      roomStorage
    });
  }

  async mapAllRoomMediaOverview(allRoomMediaOverview: PrivateStorageOverview, user: DbUser | null | undefined) {
    const grantedPermissions = getUserPermissions(user);
    const mappedAllRoomMediaOverview = cloneDeep(allRoomMediaOverview);

    const allRoomMediaItems = mappedAllRoomMediaOverview.roomStorageList.map(storage => storage.roomMediaItems).flat();
    const userMap = await this._getUserMapForRoomMediaItems(allRoomMediaItems.filter(x => !!x));

    const roomStorageList = mappedAllRoomMediaOverview.roomStorageList.map(storage => {
      const mappedRoomMediaItems = storage.roomMediaItems.map(roomMediaItem =>
        this._mapRoomMediaItem(roomMediaItem, userMap, grantedPermissions)
      );
      return { ...storage, roomMediaItems: mappedRoomMediaItems };
    });

    return { ...mappedAllRoomMediaOverview, roomStorageList };
  }

  _mapNotificationEventParams(
    eventType: EventType,
    eventParams: NotificationParams,
    allowedDocumentsById: Map<string, DocumentMetadata>,
    allowedRoomsById: Map<string, DbRoom>,
    allowedDocumentInputsById: Map<string, DbDocumentInput>
  ) {
    switch (eventType) {
      case EVENT_TYPE.documentRevisionCreated:
      case EVENT_TYPE.documentCommentCreated:
        return {
          document: allowedDocumentsById.get(eventParams.documentId!) || null
        };
      case EVENT_TYPE.roomMessageCreated:
        return {
          room: allowedRoomsById.get(eventParams.roomId!) || null
        };
      case EVENT_TYPE.documentInputCreated:
      case EVENT_TYPE.documentInputCommentCreated:
        return {
          documentInput: allowedDocumentInputsById.get(eventParams.documentInputId!) || null,
          document: allowedDocumentsById.get(eventParams.documentId!) || null,
          room: allowedRoomsById.get(eventParams.roomId!) || null
        };
      default:
        throw new Error(`Unsupported event type '${eventType}'`);
    }
  }

  async mapUserNotificationGroups(notificationGroups: NotificationGroup[], user: DbUser) {
    const occurringDocumentIds = [
      ...new Set(
        notificationGroups.map(g => (g.eventParams as NotificationParams).documentId).filter(x => typeof x === 'string')
      )
    ];
    const occuringDocumentInputIds = [
      ...new Set(
        notificationGroups
          .map(g => (g.eventParams as NotificationParams).documentInputId)
          .filter(x => typeof x === 'string')
      )
    ];

    const [occurringDocuments, occurringDocumentInputs, allowedRooms] = await Promise.all([
      this.documentStore.getDocumentsMetadataByIds(occurringDocumentIds),
      this.documentInputStore.getDocumentInputsByIds(occuringDocumentInputIds),
      this.roomStore.getRoomsOwnedOrJoinedByUser(user._id)
    ]);

    const allowedRoomsById = allowedRooms.reduce((map, item) => {
      map.set(item._id, item);
      return map;
    }, new Map<string, DbRoom>());

    const allowedDocumentsById = occurringDocuments.reduce((map, item) => {
      const isPublicDocument = !item.roomId;
      const isUserAccessibleRoomDocument = !!item.roomId && allowedRoomsById.has(item.roomId);
      if (isPublicDocument || isUserAccessibleRoomDocument) {
        map.set(item._id, item);
      }
      return map;
    }, new Map<string, DocumentMetadata>());

    const allowedDocumentInputsById = occurringDocumentInputs.reduce((map, item) => {
      const isOwnSubmittedDocumentInput = item.createdBy === user._id;
      const document = occurringDocuments.find(doc => doc._id === item.documentId);
      const room = allowedRooms.find(r => r._id === document?.roomId);

      const isOwnerOrCollaborator = !!room && (room.ownedBy === user._id || room.isCollaborative);
      if (isOwnSubmittedDocumentInput || isOwnerOrCollaborator) {
        map.set(item._id, item);
      }
      return map;
    }, new Map<string, DbDocumentInput>());

    return notificationGroups.map(group => ({
      notificationIds: group.notificationIds,
      eventType: group.eventType,
      eventParams: this._mapNotificationEventParams(
        group.eventType,
        group.eventParams,
        allowedDocumentsById,
        allowedRoomsById,
        allowedDocumentInputsById
      ),
      firstCreatedOn: group.firstCreatedOn.toISOString(),
      lastCreatedOn: group.lastCreatedOn.toISOString()
    }));
  }

  async mapBatches(batches: BatchWithTasks[], user: DbUser | null | undefined) {
    const grantedPermissions = getUserPermissions(user);
    const userIdSet = new Set(batches.map(batch => batch.createdBy));
    const users = await this.userStore.getUsersByIds(Array.from(userIdSet));

    if (users.length !== userIdSet.size) {
      throw new Error(`Was searching for ${userIdSet.size} users, but found ${users.length}`);
    }

    const userMap = new Map(users.map(u => [u._id, u]));
    return batches.map(batch => this._mapBatch(batch, userMap.get(batch.createdBy), grantedPermissions));
  }

  async mapBatch(batch: DbBatch, user: DbUser | null | undefined) {
    const mappedBatches = await this.mapBatches([batch], user);
    return mappedBatches[0];
  }

  async mapUserOwnRoomInvitations(invitation: DbRoomInvitation) {
    const room = (await this.roomStore.getRoomById(invitation.roomId))!;
    const ownerUser = (await this.userStore.getUserById(room.ownedBy))!;

    return {
      _id: invitation._id,
      token: invitation.token,
      sentOn: invitation.sentOn.toISOString(),
      expiresOn: invitation.expiresOn.toISOString(),
      room: {
        _id: room._id,
        name: room.name,
        shortDescription: room.shortDescription,
        isCollaborative: room.isCollaborative,
        ownedBy: room.ownedBy,
        owner: {
          _id: ownerUser._id,
          displayName: ownerUser!.displayName
        }
      }
    };
  }

  async mapRoom({ room, viewingUser }: { room: DbRoom; viewingUser: DbUser | null | undefined }) {
    const mappedRoom = cloneDeep(room) as unknown as Omit<DbRoom, 'members' | 'messages'> & {
      owner: ClientUser | null;
      members: ClientRoomMember[];
      messages: Mapped<DbRoomMessage>[];
    };
    const grantedPermissions = getUserPermissions(viewingUser);
    const viewingUserIsRoomOwner = viewingUser?._id === room.ownedBy;

    const ownerUser = await this.userStore.getUserById(room.ownedBy);
    mappedRoom.owner = this._mapOtherUser({ user: ownerUser, grantedPermissions });

    const memberUsers = await this.userStore.getUsersByIds(room.members.map(member => member.userId));

    mappedRoom.members = room.members.reduce<ClientRoomMember[]>((existingMemberUsers, member) => {
      const memberUser = memberUsers.find(m => member.userId === m._id);

      if (memberUser) {
        const memberUserProfileData = this.mapWebsitePublicUser({ viewedUser: memberUser, viewingUser });
        const memberEmail = viewingUserIsRoomOwner ? memberUser.email : memberUserProfileData!.email || null;

        const mappedMemberUser: ClientRoomMember = {
          userId: member.userId,
          joinedOn: member.joinedOn?.toISOString() || null,
          displayName: memberUserProfileData!.displayName,
          shortDescription: memberUserProfileData!.shortDescription,
          organization: memberUserProfileData!.organization,
          avatarUrl: memberUserProfileData!.avatarUrl
        };
        if (memberEmail) {
          mappedMemberUser.email = memberEmail;
        }
        existingMemberUsers.push(mappedMemberUser);
      }

      return existingMemberUsers;
    }, []);

    mappedRoom.messages = room.messages.map(message => ({
      ...message,
      createdOn: message.createdOn.toISOString()
    }));

    return {
      ...mappedRoom,
      createdOn: mappedRoom.createdOn.toISOString(),
      updatedOn: mappedRoom.updatedOn.toISOString()
    };
  }

  mapRoomInvitations(invitations: RoomInvitationMetadata[]) {
    return invitations.map(invitation => this._mapRoomInvitation(invitation));
  }

  mapSamlIdentityProvider(provider: IdentityProvider) {
    return {
      key: provider.key,
      displayName: provider.displayName,
      logoUrl: provider.logoUrl || null
    };
  }

  mapUserActivities(activities: UserActivity[]) {
    return activities.map(activity => ({ ...activity, timestamp: activity.timestamp.toISOString() }));
  }

  async mapUserFavorites(favorites: FavoriteWithData[], user: DbUser | null | undefined) {
    const mappedUserFavorites = [];

    for (const favorite of favorites) {
      mappedUserFavorites.push(await this._mapFavorite({ favorite, user }));
    }

    return mappedUserFavorites;
  }

  async mapDocumentComment(comment: DbDocumentComment) {
    const userMap = await this._getUserMapForComments([comment]);
    return this._mapDocumentComment(comment, userMap);
  }

  async mapDocumentComments(comments: DbDocumentComment[]) {
    const userMap = await this._getUserMapForComments(comments);
    return comments.map(comment => this._mapDocumentComment(comment, userMap));
  }

  async mapDocumentCategory(
    documentCategory: DbDocumentCategory,
    { includeMappedDocuments }: { includeMappedDocuments?: boolean } = {}
  ) {
    const userMap = await this._getUserMapForDocumentCategories([documentCategory]);
    const documentMap = includeMappedDocuments
      ? await this._getDocumentMapForDocumentCategories([documentCategory])
      : null;
    return this._mapDocumentCategory({ documentCategory, userMap, documentMap });
  }

  async mapDocumentCategories(
    documentCategories: DbDocumentCategory[],
    { includeMappedDocuments }: { includeMappedDocuments?: boolean } = {}
  ) {
    const userMap = await this._getUserMapForDocumentCategories(documentCategories);
    const documentMap = includeMappedDocuments
      ? await this._getDocumentMapForDocumentCategories(documentCategories)
      : null;
    return documentCategories.map(documentCategory =>
      this._mapDocumentCategory({ documentCategory, userMap, documentMap })
    );
  }

  async mapDocumentInput({
    documentInput,
    document
  }: {
    documentInput: DbDocumentInput;
    document?: Pick<DbDocument, 'title'>;
  }) {
    const userMap = await this._getUserMapForDocumentInputs([documentInput]);
    return this._mapDocumentInput({ documentInput, document, userMap });
  }

  async mapDocumentInputs({
    documentInputs,
    documents
  }: {
    documentInputs: DbDocumentInput[];
    documents: DocumentMetadata[];
  }) {
    const userMap = await this._getUserMapForDocumentInputs(documentInputs);
    return documentInputs.map(documentInput => {
      const document = documents.find(doc => doc._id === documentInput.documentId);
      return this._mapDocumentInput({ documentInput, document, userMap });
    });
  }

  async _mapFavorite({ favorite, user }: { favorite: FavoriteWithData; user: DbUser | null | undefined }) {
    const mappedFavorite = {
      ...favorite,
      setOn: favorite.setOn.toISOString()
    };

    switch (favorite.type) {
      case FAVORITE_TYPE.user:
        return {
          ...mappedFavorite,
          data: favorite.data
            ? await this.mapWebsitePublicUser({ viewedUser: favorite.data as DbUser, viewingUser: user })
            : null
        };
      case FAVORITE_TYPE.room:
        return {
          ...mappedFavorite,
          data: favorite.data ? await this.mapRoom({ room: favorite.data as DbRoom, viewingUser: user }) : null
        };
      case FAVORITE_TYPE.document:
        return {
          ...mappedFavorite,
          data: favorite.data ? await this.mapDocOrRevision(favorite.data as DocumentExtendedMetadata, user) : null
        };
      default:
        return mappedFavorite;
    }
  }

  _mapDocumentComment(comment: DbDocumentComment, userMap: UserMap) {
    const mappedComment = cloneDeep(comment);
    const createdBy = this._mapOtherUser({ user: userMap.get(comment.createdBy) })!;
    const deletedBy = this._mapOtherUser({ user: userMap.get(comment.deletedBy!) });

    return {
      ...mappedComment,
      createdBy,
      deletedBy,
      createdOn: mappedComment.createdOn.toISOString(),
      deletedOn: mappedComment.deletedOn && mappedComment.deletedOn.toISOString()
    };
  }

  _mapDocumentCategory({
    documentCategory,
    userMap,
    documentMap
  }: {
    documentCategory: DbDocumentCategory;
    userMap: UserMap;
    documentMap: Map<string, DocumentMetadata> | null;
  }) {
    const mappedDocumentCategory: ClientDocumentCategory = {
      _id: documentCategory._id,
      name: documentCategory.name,
      iconUrl: documentCategory.iconUrl,
      description: documentCategory.description,
      documentIds: [...documentCategory.documentIds],
      createdOn: documentCategory.createdOn.toISOString(),
      updatedOn: documentCategory.updatedOn.toISOString(),
      createdBy: this._mapOtherUser({ user: userMap.get(documentCategory.createdBy) })!,
      updatedBy: this._mapOtherUser({ user: userMap.get(documentCategory.updatedBy) })!
    };

    if (documentMap) {
      mappedDocumentCategory.documents = documentCategory.documentIds.map(documentId => {
        // The slug is always undefined, because it is read from the title
        const document = documentMap.get(documentId)!.title as unknown as { slug?: string };
        return {
          _id: documentId,
          slug: document.slug,
          title: documentMap.get(documentId)!.title
        };
      });
    }

    return mappedDocumentCategory;
  }

  _mapOtherUser({
    user,
    grantedPermissions = []
  }: {
    user: ClientUser | null | undefined;
    grantedPermissions?: Permission[];
  }) {
    if (!user) {
      return null;
    }

    const mappedUser: ClientUser = {
      _id: user._id,
      displayName: user.displayName
    };

    if (grantedPermissions.includes(permissions.MANAGE_USERS)) {
      mappedUser.email = user.email;
    }

    return mappedUser;
  }

  _mapTaskParams(rawTaskParams: Record<string, string>, taskType: TaskType) {
    switch (taskType) {
      case TASK_TYPE.documentValidation:
      case TASK_TYPE.documentRegeneration:
      case TASK_TYPE.cdnResourcesConsolidation:
        return {
          ...rawTaskParams
        };
      default:
        throw new Error(`Task param mapping for task type ${taskType} is not implemented`);
    }
  }

  _mapTaskAttempt(rawTaskAttempt: DbTaskAttempt) {
    const startedOn = rawTaskAttempt.startedOn && rawTaskAttempt.startedOn.toISOString();
    const completedOn = rawTaskAttempt.completedOn && rawTaskAttempt.completedOn.toISOString();

    return {
      ...rawTaskAttempt,
      startedOn,
      completedOn
    };
  }

  _mapTask(rawTask: DbTask) {
    const taskParams = rawTask.taskParams && this._mapTaskParams(rawTask.taskParams, rawTask.taskType);
    const attempts = rawTask.attempts && rawTask.attempts.map(attempt => this._mapTaskAttempt(attempt));

    return {
      ...rawTask,
      taskParams,
      attempts
    };
  }

  _mapBatchParams(rawBatchParams: Record<string, unknown>, batchType: BatchType) {
    switch (batchType) {
      case BATCH_TYPE.documentValidation:
      case BATCH_TYPE.documentRegeneration:
      case BATCH_TYPE.cdnResourcesConsolidation:
        return {
          ...rawBatchParams
        };
      default:
        throw new Error(`Batch param mapping for batch type ${batchType} is not implemented`);
    }
  }

  _mapBatch(rawBatch: BatchWithTasks, rawUser: DbUser | undefined, grantedPermissions: Permission[]) {
    const createdOn = rawBatch.createdOn && rawBatch.createdOn.toISOString();
    const completedOn = rawBatch.completedOn && rawBatch.completedOn.toISOString();
    const createdBy = this._mapOtherUser({ user: rawUser, grantedPermissions });
    const batchParams = this._mapBatchParams(rawBatch.batchParams, rawBatch.batchType);
    const tasks = rawBatch.tasks && rawBatch.tasks.map(task => this._mapTask(task));

    return {
      ...rawBatch,
      createdOn,
      completedOn,
      createdBy,
      batchParams,
      tasks
    };
  }

  _mapRoomInvitation(rawInvitation: RoomInvitationMetadata) {
    const sentOn = rawInvitation.sentOn && rawInvitation.sentOn.toISOString();
    const expiresOn = rawInvitation.expiresOn && rawInvitation.expiresOn.toISOString();

    return {
      ...rawInvitation,
      sentOn,
      expiresOn
    };
  }

  _mapMediaLibraryItem(
    mediaLibraryItem: MediaLibraryItemWithoutSearchTokens,
    userMap: UserMap,
    grantedPermissions: Permission[]
  ) {
    if (!mediaLibraryItem) {
      return mediaLibraryItem;
    }

    const result: Record<string, unknown> = {};

    // biome-ignore lint/suspicious/noExplicitAny: the type of the value depends on the key
    for (const [key, value] of Object.entries(mediaLibraryItem) as [string, any][]) {
      switch (key) {
        case 'url':
          result.url = getAccessibleUrl({ url: value, cdnRootUrl: this.serverConfig.cdnRootUrl });
          result.portableUrl = getPortableUrl({ url: value, cdnRootUrl: this.serverConfig.cdnRootUrl });
          break;
        case 'createdOn':
        case 'updatedOn':
          result[key] = value ? value.toISOString() : value;
          break;
        case 'createdBy':
        case 'updatedBy':
          result[key] = value ? this._mapOtherUser({ user: userMap.get(value), grantedPermissions }) : value;
          break;
        default:
          result[key] = value;
          break;
      }
    }

    return result as ClientMediaItem<MediaLibraryItemWithoutSearchTokens>;
  }

  _mapMediaTrashItem(mediaTrashItem: MediaTrashItem, userMap: UserMap, grantedPermissions: Permission[]) {
    if (!mediaTrashItem) {
      return mediaTrashItem;
    }

    const result: Record<string, unknown> = {};

    // biome-ignore lint/suspicious/noExplicitAny: the type of the value depends on the key
    for (const [key, value] of Object.entries(mediaTrashItem) as [string, any][]) {
      switch (key) {
        case 'url':
          result.url = getAccessibleUrl({ url: value, cdnRootUrl: this.serverConfig.cdnRootUrl });
          result.portableUrl = getPortableUrl({ url: value, cdnRootUrl: this.serverConfig.cdnRootUrl });
          break;
        case 'createdOn':
          result[key] = value ? value.toISOString() : value;
          break;
        case 'createdBy':
          result[key] = value ? this._mapOtherUser({ user: userMap.get(value), grantedPermissions }) : value;
          break;
        case 'originalItem':
          result[key] = value ? this._mapMediaLibraryItem(value, userMap, grantedPermissions) : value;
          break;
        default:
          result[key] = value;
          break;
      }
    }

    return result as ClientMediaItem<MediaTrashItem>;
  }

  _mapRoomMediaItem(roomMediaItem: DbRoomMediaItem, userMap: UserMap, grantedPermissions: Permission[]) {
    if (!roomMediaItem) {
      return roomMediaItem;
    }

    const result: Record<string, unknown> = {};

    // biome-ignore lint/suspicious/noExplicitAny: the type of the value depends on the key
    for (const [key, value] of Object.entries(roomMediaItem) as [string, any][]) {
      switch (key) {
        case 'url':
          result.url = getAccessibleUrl({ url: value, cdnRootUrl: this.serverConfig.cdnRootUrl });
          result.portableUrl = getPortableUrl({ url: value, cdnRootUrl: this.serverConfig.cdnRootUrl });
          break;
        case 'createdOn':
          result[key] = value ? value.toISOString() : value;
          break;
        case 'createdBy':
          result[key] = value ? this._mapOtherUser({ user: userMap.get(value), grantedPermissions }) : value;
          break;
        default:
          result[key] = value;
          break;
      }
    }

    return result as ClientMediaItem<DbRoomMediaItem>;
  }

  _mapDocumentSection(section: DbDocumentSection, userMap: UserMap, grantedPermissions: Permission[]) {
    return {
      ...section,
      deletedOn: section.deletedOn ? section.deletedOn.toISOString() : section.deletedOn,
      deletedBy: section.deletedBy
        ? this._mapOtherUser({ user: userMap.get(section.deletedBy), grantedPermissions })
        : section.deletedBy
    };
  }

  _mapDocOrRevision<T extends DocOrRevision>(docOrRevision: T, userMap: UserMap, grantedPermissions: Permission[]) {
    if (!docOrRevision) {
      return docOrRevision;
    }

    const result: Record<string, unknown> = {};

    // biome-ignore lint/suspicious/noExplicitAny: the type of the value depends on the key
    for (const [key, value] of Object.entries(docOrRevision) as [string, any][]) {
      switch (key) {
        case 'createdOn':
        case 'updatedOn':
          result[key] = value ? value.toISOString() : value;
          break;
        case 'createdBy':
        case 'updatedBy':
          result[key] = value ? this._mapOtherUser({ user: userMap.get(value), grantedPermissions }) : value;
          break;
        case 'contributors':
          result[key] = value.map((c: string) => this._mapOtherUser({ user: userMap.get(c), grantedPermissions }));
          break;
        case 'sections':
          result[key] = value.map((s: DbDocumentSection) => this._mapDocumentSection(s, userMap, grantedPermissions));
          break;
        case 'publicContext':
          result[key] = value
            ? {
                ...value,
                allowedEditors: value.allowedEditors.map((c: string) =>
                  this._mapOtherUser({ user: userMap.get(c), grantedPermissions })
                )
              }
            : value;
          break;
        case 'cdnResources':
        case 'trackedCdnResources':
        default:
          result[key] = value;
          break;
      }
    }

    return result as ClientDocOrRevision<T>;
  }

  _mapDocumentInput({
    documentInput,
    document,
    userMap
  }: {
    documentInput: DbDocumentInput;
    document: Pick<DbDocument, 'title'> | undefined;
    userMap: UserMap;
  }) {
    const mappedDocumentInput = cloneDeep(documentInput);
    const createdBy = this._mapOtherUser({ user: userMap.get(documentInput.createdBy) })!;
    const updatedBy = this._mapOtherUser({ user: userMap.get(documentInput.updatedBy) })!;

    Object.values(mappedDocumentInput.sections!).forEach(section => {
      // The comments are changed in place, so they have the types of the source and of the result here
      (section.comments as (DbDocumentInputComment | ClientDocumentInputComment)[]).forEach(comment => {
        comment.createdOn = (comment.createdOn as Date).toISOString();
        comment.createdBy = this._mapOtherUser({ user: userMap.get(comment.createdBy as string) })!;
        comment.deletedOn = comment.deletedOn ? (comment.deletedOn as Date).toISOString() : '';
        comment.deletedBy = this._mapOtherUser({ user: userMap.get(comment.deletedBy as string) });
      });
    });

    return {
      ...mappedDocumentInput,
      sections: mappedDocumentInput.sections as Record<string, ClientSectionInput> | undefined,
      documentTitle: document?.title,
      createdBy,
      updatedBy,
      createdOn: mappedDocumentInput.createdOn.toISOString(),
      updatedOn: mappedDocumentInput.updatedOn && mappedDocumentInput.updatedOn.toISOString()
    };
  }

  _isDeletedSection(section: DbDocumentSection) {
    return section.deletedOn || section.deletedBy || section.deletedBecause || !section.content;
  }

  async _getUserMapForDocsOrRevisions(docsOrRevisions: DocOrRevision[]) {
    const userIds = extractUserIdsFromDocsOrRevisions(docsOrRevisions);
    const users = await this.userStore.getUsersByIds(userIds);
    if (users.length !== userIds.length) {
      throw new Error(`Was searching for ${userIds.length} users, but found ${users.length}`);
    }

    return new Map(users.map(u => [u._id, u]));
  }

  async _getUserMapForComments(comments: DbDocumentComment[]) {
    const createdByUserIds = comments.map(comment => comment.createdBy).filter(comment => comment);
    const deletedByUserIds = comments.map(comment => comment.deletedBy).filter(comment => comment);

    const userIds = [...new Set([...createdByUserIds, ...deletedByUserIds])] as string[];
    const users = await this.userStore.getUsersByIds(userIds);

    if (users.length !== userIds.length) {
      throw new Error(`Was searching for ${userIds.length} users, but found ${users.length}`);
    }

    return new Map(users.map(u => [u._id, u]));
  }

  async _getUserMapForMediaLibraryItems(mediaLibraryItems: MediaLibraryItemWithoutSearchTokens[]) {
    const userIds = extractUserIdsFromMediaLibraryItems(mediaLibraryItems);
    const users = await this.userStore.getUsersByIds(userIds);
    if (users.length !== userIds.length) {
      throw new Error(`Was searching for ${userIds.length} users, but found ${users.length}`);
    }

    return new Map(users.map(u => [u._id, u]));
  }

  async _getUserMapForMediaTrashItems(mediaTrashItems: MediaTrashItem[]) {
    const userIds = extractUserIdsFromMediaTrashItems(mediaTrashItems);
    const users = await this.userStore.getUsersByIds(userIds);
    if (users.length !== userIds.length) {
      throw new Error(`Was searching for ${userIds.length} users, but found ${users.length}`);
    }

    return new Map(users.map(u => [u._id, u]));
  }

  async _getUserMapForRoomMediaItems(roomMediaItems: DbRoomMediaItem[]) {
    const userIds = extractUserIdsFromRoomMediaItems(roomMediaItems);
    const users = await this.userStore.getUsersByIds(userIds);
    if (users.length !== userIds.length) {
      throw new Error(`Was searching for ${userIds.length} users, but found ${users.length}`);
    }

    return new Map(users.map(u => [u._id, u]));
  }

  async _getUserMapForDocumentInputs(documentInputs: DbDocumentInput[]) {
    const createdByUserIds = documentInputs.map(input => input.createdBy);
    const updatedByUserIds = documentInputs.map(input => input.updatedBy);

    const sectionsData = documentInputs.flatMap(documentInput => Object.values(documentInput.sections!));
    const commentsData = sectionsData.flatMap(sectionData => sectionData.comments);
    const commentsCreatedByUserIds = commentsData.map(commentData => commentData.createdBy);
    const commentsDeletedByUserIds = commentsData.map(commentData => commentData.deletedBy).filter(x => x);

    const userIds = [
      ...new Set([...createdByUserIds, ...updatedByUserIds, ...commentsCreatedByUserIds, ...commentsDeletedByUserIds])
    ] as string[];
    const users = await this.userStore.getUsersByIds(userIds);

    if (users.length !== userIds.length) {
      throw new Error(`Was searching for ${userIds.length} users, but found ${users.length}`);
    }

    return new Map(users.map(u => [u._id, u]));
  }

  async _getUserMapForDocumentCategories(documentCategories: DbDocumentCategory[]) {
    const createdByUserIds = documentCategories.map(documentCategory => documentCategory.createdBy);
    const updatedByUserIds = documentCategories.map(documentCategory => documentCategory.updatedBy);

    const userIds = [...new Set([...createdByUserIds, ...updatedByUserIds])];
    const users = await this.userStore.getUsersByIds(userIds);

    if (users.length !== userIds.length) {
      throw new Error(`Was searching for ${userIds.length} users, but found ${users.length}`);
    }

    return new Map(users.map(u => [u._id, u]));
  }

  async _getDocumentMapForDocumentCategories(documentCategories: DbDocumentCategory[]) {
    const documentIds = ensureIsUnique(documentCategories.flatMap(documentCategory => documentCategory.documentIds));
    const documents = await this.documentStore.getDocumentsMetadataByIds(documentIds);

    if (documents.length !== documentIds.length) {
      throw new Error(`Was searching for ${documentIds.length} documents, but found ${documents.length}`);
    }

    return new Map(documents.map(d => [d._id, d]));
  }
}

export default ClientDataMappingService;
