import type { MediaTrashItem, MediaTrashItemMetadata } from '../stores/media-trash-item-store.ts';
import type { Filter } from 'mongodb';
import type { MediaUsageKey } from '../utils/media-usage-utils.ts';
import type { DbMediaLibraryItem, DbMediaLibraryItemMetadata } from '../domain/schemas/media-library-item-schemas.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { MediaLibraryItemWithoutSearchTokens } from '../stores/media-library-item-store.ts';
import type { ResourceType } from '../domain/constants.ts';
import type { JobContext } from './scheduling/job-types.ts';
import type { UploadedFile } from '../utils/storage-utils.ts';
import { firstBy } from 'thenby';
import mime from 'mime';
import dayjs from 'dayjs';
import Cdn from '../stores/cdn.ts';
import httpErrors from 'http-errors';
import Logger from '../common/logger.ts';
import uniqueId from '../utils/unique-id.ts';
import urlUtils from '../utils/url-utils.ts';
import cloneDeep from '../utils/clone-deep.ts';
import UserStore, { type IdAndDisplayName } from '../stores/user-store.ts';
import RoomStore from '../stores/room-store.ts';
import SettingStore from '../stores/setting-store.ts';
import escapeStringRegexp from 'escape-string-regexp';
import DocumentStore from '../stores/document-store.ts';
import transliterate from '@sindresorhus/transliterate';
import ServerConfig from '../bootstrap/server-config.ts';
import { ensureIsUnique } from '../utils/array-utils.ts';
import { getResourceType } from '../utils/resource-utils.ts';
import { ensureKeyIsExcluded } from '../utils/object-utils.ts';
import TransactionRunner from '../stores/transaction-runner.ts';
import { createTextSearchQuery } from '../utils/query-utils.ts';
import MediaTrashItemStore from '../stores/media-trash-item-store.ts';
import DocumentRevisionStore from '../stores/document-revision-store.ts';
import DocumentCategoryStore from '../stores/document-category-store.ts';
import MediaLibraryItemStore from '../stores/media-library-item-store.ts';
import { getAccessibleUrl, getPortableUrl } from '../utils/source-utils.ts';
import { CDN_URL_PREFIX, DEFAULT_CONTENT_TYPE } from '../domain/constants.ts';
import { MEDIA_USAGE_KEY, MEDIA_USAGE_KEYS } from '../utils/media-usage-utils.ts';
import { createUniqueStorageFileName, getMediaLibraryPath, getMediaTrashPath } from '../utils/storage-utils.ts';

const logger = new Logger(import.meta.url);

const { NotFound } = httpErrors;

/** What a user enters for a media library item */
type MediaLibraryItemData = Omit<DbMediaLibraryItemMetadata, 'searchTokens' | 'updatedBy' | 'updatedOn' | 'tags'> & {
  tags?: string[];
};

// Which kinds of usage there are for a URL
type UsageMap = Map<string, Partial<Record<MediaUsageKey, boolean>>>;

type AffectedDocument = {
  _id: string;
  title: string;
  slug: string;
  firstAffectedRevisionId: string;
  affectedRevisionCount: number;
};

export type MediaLibraryItemUsage = Awaited<ReturnType<MediaLibraryService['getMediaLibraryItemUsageByName']>>;

class MediaLibraryService {
  static dependencies = [
    Cdn,
    MediaLibraryItemStore,
    DocumentCategoryStore,
    DocumentRevisionStore,
    MediaTrashItemStore,
    DocumentStore,
    UserStore,
    RoomStore,
    SettingStore,
    TransactionRunner,
    ServerConfig
  ];

  cdn: Cdn;
  mediaLibraryItemStore: MediaLibraryItemStore;
  documentCategoryStore: DocumentCategoryStore;
  documentRevisionStore: DocumentRevisionStore;
  mediaTrashItemStore: MediaTrashItemStore;
  documentStore: DocumentStore;
  userStore: UserStore;
  roomStore: RoomStore;
  settingStore: SettingStore;
  transactionRunner: TransactionRunner;
  serverConfig: ServerConfig;

  constructor(
    cdn: Cdn,
    mediaLibraryItemStore: MediaLibraryItemStore,
    documentCategoryStore: DocumentCategoryStore,
    documentRevisionStore: DocumentRevisionStore,
    mediaTrashItemStore: MediaTrashItemStore,
    documentStore: DocumentStore,
    userStore: UserStore,
    roomStore: RoomStore,
    settingStore: SettingStore,
    transactionRunner: TransactionRunner,
    serverConfig: ServerConfig
  ) {
    this.cdn = cdn;
    this.mediaLibraryItemStore = mediaLibraryItemStore;
    this.documentCategoryStore = documentCategoryStore;
    this.documentRevisionStore = documentRevisionStore;
    this.mediaTrashItemStore = mediaTrashItemStore;
    this.documentStore = documentStore;
    this.userStore = userStore;
    this.roomStore = roomStore;
    this.settingStore = settingStore;
    this.transactionRunner = transactionRunner;
    this.serverConfig = serverConfig;
  }

  getAllMediaLibraryItems() {
    return this.mediaLibraryItemStore.getAllMediaLibraryItems();
  }

  async getAllMediaLibraryItemsWithUsage({ fromTrash = false }: { fromTrash?: boolean }) {
    const userMap = new Map<string, IdAndDisplayName>();
    const usageMap: UsageMap = new Map();
    const mediaLibraryUrlPrefix = `${CDN_URL_PREFIX}${getMediaLibraryPath()}/`;
    const emptyUsageMapEntry = Object.fromEntries(
      MEDIA_USAGE_KEYS.filter(key => key !== MEDIA_USAGE_KEY.X).map(key => [key, false])
    );

    const addToUserMap = (users: IdAndDisplayName[]) => {
      for (const user of users) {
        userMap.set(user._id, user);
      }
    };

    const addToUsageMap = (urls: string[], usageCharCode: MediaUsageKey) => {
      for (const url of urls) {
        if (url.startsWith(mediaLibraryUrlPrefix)) {
          let entry = usageMap.get(url);
          if (!entry) {
            entry = { ...emptyUsageMapEntry };
            usageMap.set(url, entry);
          }
          entry[usageCharCode] = true;
        }
      }
    };

    const mapUser = (userId: string) => {
      const entry = userMap.get(userId);
      if (!entry) {
        throw new Error(`User with ID '${userId}' could not be found`);
      }
      return entry;
    };

    const mapMediaLibraryItem = (item: MediaLibraryItemWithoutSearchTokens) => {
      const { url } = item;
      return {
        ...item,
        createdBy: mapUser(item.createdBy),
        updatedBy: mapUser(item.updatedBy),
        url: getAccessibleUrl({ url, cdnRootUrl: this.serverConfig.cdnRootUrl }),
        portableUrl: getPortableUrl({ url, cdnRootUrl: this.serverConfig.cdnRootUrl })
      };
    };

    const mapMediaTrashItem = (item: MediaTrashItem) => {
      const { url } = item;
      return {
        ...ensureKeyIsExcluded(item, 'originalItem'),
        createdBy: mapUser(item.createdBy),
        expiresOn: dayjs(item.createdOn).add(this.serverConfig.mediaTrashExpiryTimeoutInDays, 'days').toDate(),
        url: getAccessibleUrl({ url, cdnRootUrl: this.serverConfig.cdnRootUrl }),
        portableUrl: getPortableUrl({ url, cdnRootUrl: this.serverConfig.cdnRootUrl })
      };
    };

    const [items] = await Promise.all([
      fromTrash
        ? this.mediaTrashItemStore.getAllMediaTrashItems()
        : this.mediaLibraryItemStore.getAllMediaLibraryItems(),
      this.userStore.getAllUserIdsAndDisplayNames().then(addToUserMap),
      this.documentStore
        .getAllCdnResourcesReferencedFromNonArchivedDocuments()
        .then(url => addToUsageMap(url, MEDIA_USAGE_KEY.D)),
      this.documentStore
        .getAllTrackedCdnResourcesReferencedFromNonArchivedDocuments()
        .then(url => addToUsageMap(url, MEDIA_USAGE_KEY.H)),
      this.documentStore
        .getAllTrackedCdnResourcesReferencedFromArchivedDocuments()
        .then(url => addToUsageMap(url, MEDIA_USAGE_KEY.A)),
      this.documentStore
        .getAllTrackedCdnResourcesReferencedFromRoomDocuments()
        .then(url => addToUsageMap(url, MEDIA_USAGE_KEY.R)),
      this.documentCategoryStore
        .getAllCdnResourcesReferencedFromDocumentCategories()
        .then(url => addToUsageMap(url, MEDIA_USAGE_KEY.C)),
      this.userStore.getAllCdnResourcesReferencedFromUsers().then(url => addToUsageMap(url, MEDIA_USAGE_KEY.U)),
      this.roomStore.getAllCdnResourcesReferencedFromRoomsMetadata().then(url => addToUsageMap(url, MEDIA_USAGE_KEY.R)),
      this.settingStore.getAllCdnResourcesReferencedFromSettings().then(url => addToUsageMap(url, MEDIA_USAGE_KEY.S))
    ]);

    return fromTrash
      ? (items as MediaTrashItem[]).map(item => ({
          key: item._id,
          mediaLibraryItem: mapMediaLibraryItem(item.originalItem),
          mediaTrashItem: mapMediaTrashItem(item),
          usage: this._getMediaLibraryItemResourceUsage(item.originalItem, usageMap)
        }))
      : (items as MediaLibraryItemWithoutSearchTokens[]).map(item => ({
          key: item._id,
          mediaLibraryItem: mapMediaLibraryItem(item),
          mediaTrashItem: null,
          usage: this._getMediaLibraryItemResourceUsage(item, usageMap)
        }));
  }

  async getMediaLibraryItemUsageByName({ mediaLibraryItemName }: { mediaLibraryItemName: string }) {
    await new Promise<void>(resolve => {
      setTimeout(() => resolve(), 5000);
    });

    const storagePath = urlUtils.concatParts(getMediaLibraryPath(), mediaLibraryItemName);
    const cdnResourceName = `${CDN_URL_PREFIX}${storagePath}`;

    const [affectedFirstDocumentRevisions, documentCategories, users, rooms, settings] = await Promise.all([
      this.documentRevisionStore.getFirstAffectedDocumentRevisionsPerDocumentByReferencedCdnResourceName(
        cdnResourceName
      ),
      this.documentCategoryStore.getAllDocumentCategoriesByReferencedCdnResourceName(cdnResourceName),
      this.userStore.getAllUsersByReferencedCdnResourceName(cdnResourceName),
      this.roomStore.getAllRoomsByReferencedCdnResourceName(cdnResourceName),
      this.settingStore.getAllSettingsByReferencedCdnResourceName(cdnResourceName)
    ]);

    const affectedRoomIds = new Set<string>();
    const affectedRoomDocumentIds = new Set<string>();
    const affectedPublicDocumentIds = new Set<string>();

    const nonArchivedDocuments: AffectedDocument[] = [];
    const nonArchivedDocumentsWithHistory: AffectedDocument[] = [];
    const archivedDocumentsWithHistory: AffectedDocument[] = [];

    for (const revision of affectedFirstDocumentRevisions) {
      const resultDoc = {
        _id: revision.documentId,
        title: revision.documentTitle,
        slug: revision.documentSlug,
        firstAffectedRevisionId: revision._id,
        affectedRevisionCount: revision.affectedRevisionCount
      };

      if (revision.roomId) {
        affectedRoomIds.add(revision.roomId);
        affectedRoomDocumentIds.add(revision.documentId);
      } else {
        affectedPublicDocumentIds.add(revision.documentId);
        if (revision.isDocumentArchived) {
          archivedDocumentsWithHistory.push(resultDoc);
        } else {
          nonArchivedDocumentsWithHistory.push(resultDoc);
          if (revision.isResourceUsedInDocument) {
            nonArchivedDocuments.push(resultDoc);
          }
        }
      }
    }

    for (const room of rooms) {
      affectedRoomIds.add(room._id);
    }

    return {
      publicUsage: {
        nonArchivedDocuments,
        nonArchivedDocumentsWithHistory,
        archivedDocumentsWithHistory,
        documentCategories,
        users,
        settingCount: settings.length,
        documentCount: affectedPublicDocumentIds.size
      },
      privateUsage: {
        roomContentCount: rooms.length,
        roomDocumentCount: affectedRoomDocumentIds.size,
        roomCount: affectedRoomIds.size
      }
    };
  }

  async getMediaLibraryItemsCount() {
    const count = await this.mediaLibraryItemStore.getMediaLibraryItemsCount();
    return count;
  }

  async getSearchableMediaLibraryItems({
    query,
    resourceTypes = null
  }: {
    query: string;
    resourceTypes?: ResourceType[] | null;
  }) {
    const textQuery = createTextSearchQuery(query, 'searchTokens');
    if (!textQuery.isValid) {
      return [];
    }

    const textAndResourceTypeQueryConditions = [textQuery.query as Filter<DbMediaLibraryItem>];
    if (resourceTypes) {
      textAndResourceTypeQueryConditions.push({ resourceType: { $in: resourceTypes } });
    }

    const mediaLibraryItems = await this.mediaLibraryItemStore.getMediaLibraryItemsWithSearchTokensByConditions(
      textAndResourceTypeQueryConditions
    );

    const itemsWithRelevance = mediaLibraryItems
      .map(item => {
        const exactTokenMatchCount = item.searchTokens.filter(searchToken =>
          textQuery.positiveTokens.has(searchToken.toLowerCase())
        ).length;
        delete (item as Partial<typeof item>).searchTokens;
        return { ...item, relevance: exactTokenMatchCount };
      })
      .sort(
        firstBy<MediaLibraryItemWithoutSearchTokens & { relevance: number }>(item => item.relevance).thenBy(
          item => item.name
        )
      );

    return itemsWithRelevance;
  }

  async getMediaLibraryItemByUrl({ url }: { url: string }) {
    const mediaLibraryItem = await this.mediaLibraryItemStore.getMediaLibraryItemByUrl(url);
    return mediaLibraryItem || null;
  }

  async getMediaLibraryItemById(mediaLibraryItemId: string) {
    const mediaLibraryItem = await this.mediaLibraryItemStore.getMediaLibraryItemById(mediaLibraryItemId);
    return mediaLibraryItem || null;
  }

  async createMediaLibraryItem({
    file,
    metadata,
    user
  }: {
    file: UploadedFile;
    metadata: MediaLibraryItemData;
    user: DbUser;
  }) {
    const now = new Date();
    const mediaLibraryItemId = uniqueId.create();

    const storageFileName = createUniqueStorageFileName(file.originalname, () => mediaLibraryItemId);
    const storagePath = urlUtils.concatParts(getMediaLibraryPath(), storageFileName);
    const storageUrl = `${CDN_URL_PREFIX}${storagePath}`;

    const resourceType = getResourceType(storageUrl);
    const contentType = mime.getType(storageUrl) || DEFAULT_CONTENT_TYPE;
    const size = file.size;
    const tags = ensureIsUnique(metadata.tags || []);

    const newMediaLibraryItem = {
      _id: mediaLibraryItemId,
      resourceType,
      contentType,
      size,
      createdBy: user._id,
      createdOn: now,
      updatedBy: user._id,
      updatedOn: now,
      url: storageUrl,
      name: storageFileName,
      shortDescription: metadata.shortDescription,
      languages: metadata.languages,
      allRightsReserved: metadata.allRightsReserved,
      licenses: metadata.licenses,
      tags,
      searchTokens: ensureIsUnique([...tags.map(tag => transliterate(tag)), transliterate(storageFileName)])
    };

    try {
      await this.cdn.moveObject(file.key, storagePath);
      return this.mediaLibraryItemStore.insertMediaLibraryItem(newMediaLibraryItem);
    } catch (error) {
      await this.cdn.deleteObject(storagePath);
      throw error;
    }
  }

  async updateMediaLibraryItem({
    mediaLibraryItemId,
    data,
    user
  }: {
    mediaLibraryItemId: string;
    data: MediaLibraryItemData;
    user: DbUser;
  }) {
    const mediaLibraryItem = await this.mediaLibraryItemStore.getMediaLibraryItemById(mediaLibraryItemId);
    if (!mediaLibraryItem) {
      throw new NotFound();
    }

    const now = new Date();
    const tags = ensureIsUnique(data.tags || []);

    const newMediaLibraryItemMetadata = {
      updatedBy: user._id,
      updatedOn: now,
      shortDescription: data.shortDescription,
      languages: data.languages,
      allRightsReserved: data.allRightsReserved,
      licenses: data.licenses,
      tags,
      searchTokens: ensureIsUnique([...tags.map(tag => transliterate(tag)), transliterate(mediaLibraryItem.name)])
    };

    return this.mediaLibraryItemStore.updateMediaLibraryItem(mediaLibraryItemId, newMediaLibraryItemMetadata);
  }

  async deleteMediaLibraryItem({ mediaLibraryItemId, user }: { mediaLibraryItemId: string; user: DbUser }) {
    const oldMediaLibraryItem =
      await this.mediaLibraryItemStore.getMediaLibraryItemWithSearchTokensById(mediaLibraryItemId);
    if (oldMediaLibraryItem) {
      const now = new Date();
      const newMediaTrashItemId = uniqueId.create();

      const oldStoragePath = urlUtils.concatParts(getMediaLibraryPath(), oldMediaLibraryItem.name);
      const newStoragePath = urlUtils.concatParts(getMediaTrashPath(), oldMediaLibraryItem.name);
      const newStorageUrl = `${CDN_URL_PREFIX}${newStoragePath}`;

      const newMediaTrashItem = {
        _id: newMediaTrashItemId,
        resourceType: oldMediaLibraryItem.resourceType,
        contentType: oldMediaLibraryItem.contentType,
        size: oldMediaLibraryItem.size,
        createdOn: now,
        createdBy: user._id,
        url: newStorageUrl,
        name: oldMediaLibraryItem.name,
        originalItem: cloneDeep(oldMediaLibraryItem)
      };

      await this.transactionRunner.run(async session => {
        await this.mediaTrashItemStore.insertMediaTrashItem(newMediaTrashItem, { session });
        await this.mediaLibraryItemStore.deleteMediaLibraryItem(mediaLibraryItemId, { session });
      });

      try {
        await this.cdn.moveObject(oldStoragePath, newStoragePath);
      } catch (error) {
        logger.error(
          `Error moving ${oldStoragePath} to ${newStoragePath} while deleting media library item with ID ${mediaLibraryItemId}`,
          error
        );
      }
    }
  }

  async deleteMediaTrashItem({ mediaTrashItemId }: { mediaTrashItemId: string }) {
    const itemToDelete = await this.mediaTrashItemStore.getMediaTrashItemMetadataById(mediaTrashItemId);
    if (itemToDelete) {
      await this._deleteMediaTrashItem(itemToDelete);
    }
  }

  async restoreMediaTrashItem({ mediaTrashItemId }: { mediaTrashItemId: string }) {
    const oldMediaTrashItem = await this.mediaTrashItemStore.getMediaTrashItemWithSearchTokensById(mediaTrashItemId);
    if (oldMediaTrashItem) {
      const newMediaLibraryItem = cloneDeep(oldMediaTrashItem.originalItem);

      const oldStoragePath = urlUtils.concatParts(getMediaTrashPath(), oldMediaTrashItem.name);
      const newStoragePath = urlUtils.concatParts(getMediaLibraryPath(), newMediaLibraryItem.name);

      await this.transactionRunner.run(async session => {
        await this.mediaLibraryItemStore.insertMediaLibraryItem(newMediaLibraryItem, { session });
        await this.mediaTrashItemStore.deleteMediaTrashItem(oldMediaTrashItem._id, { session });
      });

      try {
        await this.cdn.moveObject(oldStoragePath, newStoragePath);
      } catch (error) {
        logger.error(
          `Error moving ${oldStoragePath} to ${newStoragePath} while restoring media trash item with ID ${mediaTrashItemId}`,
          error
        );
      }
    }
  }

  async cleanupMediaTrash(context: JobContext) {
    const now = new Date();
    const beforeDate = dayjs(now).add(this.serverConfig.mediaTrashExpiryTimeoutInDays, 'days').toDate();

    const itemsToDelete = await this.mediaTrashItemStore.getMediaTrashItemsMetadataCreatedBefore(beforeDate);
    if (!itemsToDelete.length) {
      logger.info('Cleaning up media trash: no items to delete');
      return;
    }

    for (const itemToDelete of itemsToDelete) {
      if (context.cancellationRequested) {
        logger.info('Cleaning up media trash has been cancelled');
        return;
      }

      await this._deleteMediaTrashItem(itemToDelete);
    }
  }

  async _deleteMediaTrashItem(itemToDelete: MediaTrashItemMetadata) {
    const storagePath = urlUtils.concatParts(getMediaTrashPath(), itemToDelete.name);
    try {
      await this.cdn.deleteObject(storagePath);
      await this.mediaTrashItemStore.deleteMediaTrashItem(itemToDelete._id);
      logger.info(`Successfully deleted ${storagePath} and media trash item with ID ${itemToDelete._id}`);
    } catch (error) {
      logger.error(`Error deleting ${storagePath} and media trash item with ID ${itemToDelete._id}`, error);
    }
  }

  async getMediaLibraryItemTagsMatchingText(searchString: string) {
    const sanitizedSearchString = escapeStringRegexp((searchString || '').trim());
    const result = await this.mediaLibraryItemStore.getMediaLibraryItemTagsMatchingText(sanitizedSearchString);
    return result[0]?.uniqueTags || [];
  }

  _getMediaLibraryItemResourceUsage(mediaLibraryItem: MediaLibraryItemWithoutSearchTokens, usageMap: UsageMap) {
    let usage = '';
    const urlEntry = usageMap.get(mediaLibraryItem.url);

    if (urlEntry) {
      for (const mediaUsageKey of MEDIA_USAGE_KEYS) {
        if (urlEntry[mediaUsageKey]) {
          usage += mediaUsageKey;
        }
      }
    }

    // X is not used in `usageMap`, because it is the natural
    // result in case no other usage key can be applied:
    return usage || MEDIA_USAGE_KEY.X;
  }
}

export default MediaLibraryService;
