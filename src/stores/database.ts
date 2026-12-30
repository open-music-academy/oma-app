import { firstBy } from 'thenby';
import url from 'node:url';
import { appPaths } from '../utils/app-paths.ts';
import path from 'node:path';
import Logger from '../common/logger.ts';
import { readdir } from 'node:fs/promises';
import { Umzug, MongoDBStorage } from 'umzug';
import usersSpec from './collection-specs/users.ts';
import tasksSpec from './collection-specs/tasks.ts';
import roomsSpec from './collection-specs/rooms.ts';
import locksSpec from './collection-specs/locks.ts';
import eventsSpec from './collection-specs/events.ts';
import batchesSpec from './collection-specs/batches.ts';
import { MongoClient, ServerApiVersion } from 'mongodb';
import type { ClientSession, Collection, Db, IndexDescription, MongoServerError } from 'mongodb';
import type { DbBatch } from './batch-store.ts';
import type { DbContactRequest } from '../domain/schemas/contact-request-schemas.ts';
import type { DbDocumentCategory } from '../domain/schemas/document-category-schemas.ts';
import type { DbDocumentComment } from '../domain/schemas/document-comment-schemas.ts';
import type { DbDocumentInputMediaItem } from '../domain/schemas/document-input-media-item-schemas.ts';
import type { DbDocumentInput } from '../domain/schemas/document-input-schemas.ts';
import type { DbDocumentRating } from './document-rating-store.ts';
import type { DbDocumentRequest } from '../domain/schemas/document-request-schemas.ts';
import type { DbDocument, DbDocumentRevision } from '../domain/schemas/document-schemas.ts';
import type { DbEvent } from '../domain/schemas/event-schemas.ts';
import type { DbExternalAccount } from '../domain/schemas/external-account-schemas.ts';
import type { DbLock } from './lock-store.ts';
import type { DbMediaLibraryItem } from '../domain/schemas/media-library-item-schemas.ts';
import type { DbMediaTrashItem } from '../domain/schemas/media-trash-item-schemas.ts';
import type { DbNotification } from '../domain/schemas/notification-schemas.ts';
import type { DbPasswordResetRequest } from './password-reset-request-store.ts';
import type { DbRequestLimitRecord } from './request-limit-record-store.ts';
import type { DbRoom, DbRoomInvitation } from '../domain/schemas/room-schemas.ts';
import type { DbRoomMediaItem } from '../domain/schemas/room-media-item-schemas.ts';
import type { DbSearchRequest } from '../domain/schemas/search-request-schemas.ts';
import type { DbSetting } from './setting-store.ts';
import type { DbStoragePlan } from '../domain/schemas/storage-plan-schemas.ts';
import type { DbTask } from './task-store.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbOrder } from './order-store-base.ts';
import settingsSpec from './collection-specs/settings.ts';
import sessionsSpec from './collection-specs/sessions.ts';
import documentsSpec from './collection-specs/documents.ts';
import storagePlansSpec from './collection-specs/storage-plans.ts';
import notificationsSpec from './collection-specs/notifications.ts';
import { DISPOSAL_PRIORITY, getDisposalInfo } from '../common/di.ts';
import documentInputsSpec from './collection-specs/document-inputs.ts';
import documentOrdersSpec from './collection-specs/document-orders.ts';
import searchRequestsSpec from './collection-specs/search-requests.ts';
import roomMediaItemsSpec from './collection-specs/room-media-items.ts';
import documentRatingsSpec from './collection-specs/document-ratings.ts';
import roomInvitationsSpec from './collection-specs/room-invitations.ts';
import contactRequestsSpec from './collection-specs/contact-requests.ts';
import mediaTrashItemsSpec from './collection-specs/media-trash-items.ts';
import documentCommentsSpec from './collection-specs/document-comments.ts';
import documentRequestsSpec from './collection-specs/document-requests.ts';
import externalAccountsSpec from './collection-specs/external-accounts.ts';
import documentRevisionsSpec from './collection-specs/document-revisions.ts';
import mediaLibraryItemsSpec from './collection-specs/media-library-items.ts';
import documentCategoriesSpec from './collection-specs/document-categories.ts';
import requestLimitRecordsSpec from './collection-specs/request-limit-records.ts';
import passwordResetRequestsSpec from './collection-specs/password-reset-requests.ts';
import documentInputMediaItemsSpec from './collection-specs/document-input-media-items.ts';

const MONGO_ERROR_CODE_INDEX_KEY_SPECS_CONFLICT = 86;
const MIGRATION_FILE_NAME_PATTERN = /^educandu-\d{4}-\d{2}-\d{2}-.*(?<!\.spec)(?<!\.specs)(?<!\.test)\.(js|ts)$/;

const logger = new Logger(import.meta.url);

export type CollectionSpec = {
  name: string;
  indexes: IndexDescription[];
};

export type StoreOptions = {
  session?: ClientSession;
};

// 'roomContext.draft' selects a part of the property roomContext
type ProjectedKey<Key> = Key extends `${infer Root}.${string}` ? Root : Key;

// What a query returns that selects the properties of the projection
export type Projected<T, Projection> = Pick<T, Extract<ProjectedKey<keyof Projection>, keyof T>>;

type DatabaseOptions = {
  connectionString: string;
};

type Migration = {
  name: string;
  up(): Promise<void>;
  down(): Promise<void>;
};

type MigrationClass = new (db: Db, mongoClient: MongoClient) => Migration;

const collectionSpecs: CollectionSpec[] = [
  usersSpec,
  tasksSpec,
  locksSpec,
  roomsSpec,
  eventsSpec,
  batchesSpec,
  settingsSpec,
  sessionsSpec,
  documentsSpec,
  storagePlansSpec,
  notificationsSpec,
  documentInputsSpec,
  documentOrdersSpec,
  searchRequestsSpec,
  roomMediaItemsSpec,
  documentRatingsSpec,
  roomInvitationsSpec,
  contactRequestsSpec,
  mediaTrashItemsSpec,
  documentCommentsSpec,
  documentRequestsSpec,
  externalAccountsSpec,
  documentRevisionsSpec,
  mediaLibraryItemsSpec,
  documentCategoriesSpec,
  requestLimitRecordsSpec,
  passwordResetRequestsSpec,
  documentInputMediaItemsSpec
];

class Database {
  // The collections are set by connect()
  declare batches: Collection<DbBatch>;
  declare contactRequests: Collection<DbContactRequest>;
  declare documentCategories: Collection<DbDocumentCategory>;
  declare documentComments: Collection<DbDocumentComment>;
  declare documentInputMediaItems: Collection<DbDocumentInputMediaItem>;
  declare documentInputs: Collection<DbDocumentInput>;
  declare documentRatings: Collection<DbDocumentRating>;
  declare documentRequests: Collection<DbDocumentRequest>;
  declare documentRevisions: Collection<DbDocumentRevision>;
  declare documents: Collection<DbDocument>;
  declare events: Collection<DbEvent>;
  declare externalAccounts: Collection<DbExternalAccount>;
  declare locks: Collection<DbLock>;
  declare mediaLibraryItems: Collection<DbMediaLibraryItem>;
  declare mediaTrashItems: Collection<DbMediaTrashItem>;
  declare notifications: Collection<DbNotification>;
  declare passwordResetRequests: Collection<DbPasswordResetRequest>;
  declare requestLimitRecords: Collection<DbRequestLimitRecord>;
  declare roomInvitations: Collection<DbRoomInvitation>;
  declare roomMediaItems: Collection<DbRoomMediaItem>;
  declare rooms: Collection<DbRoom>;
  declare searchRequests: Collection<DbSearchRequest>;
  declare settings: Collection<DbSetting>;
  declare storagePlans: Collection<DbStoragePlan>;
  declare tasks: Collection<DbTask>;
  declare users: Collection<DbUser>;
  declare documentOrders: Collection<DbOrder>;
  declare sessions: Collection;

  // null until connect()
  _db: Db | null;
  _mongoClient: MongoClient | null;
  _connectionString: string;

  constructor(connectionString: string) {
    this._db = null;
    this._mongoClient = null;
    this._connectionString = connectionString;
  }

  async connect() {
    logger.info('Trying to connect to MongoDB');
    const mongoOptions = { serverApi: ServerApiVersion.v1 };
    this._mongoClient = await MongoClient.connect(this._connectionString, mongoOptions);
    logger.info('Successfully connected to MongoDB');
    this._db = this._mongoClient.db();
    const collections = Object.fromEntries(collectionSpecs.map(({ name }) => [name, this._db!.collection(name)]));
    Object.assign(this, collections);
  }

  startSession() {
    return this._mongoClient!.startSession();
  }

  async checkDb() {
    await Promise.all(collectionSpecs.map(collectionSpec => this.createCollection(collectionSpec)));
  }

  async createCollection(collectionSpec: CollectionSpec) {
    const collectionName = collectionSpec.name;
    const indexes = collectionSpec.indexes || [];

    const existingCollections = await this._db!.listCollections().toArray();
    const collectionExists = existingCollections.map(col => col.name).includes(collectionName);

    if (collectionExists) {
      logger.info(`Collection ${collectionName} already exists. Skipping creation.`);
    } else {
      logger.info(`Creating collection ${collectionName} on MongoDB.`);
      await this._db!.createCollection(collectionName);
    }

    const collection = this._db!.collection(collectionName);

    if (indexes.length) {
      try {
        logger.info(`Creating ${indexes.length} indexes on MongoDB collection ${collectionName}`);
        await collection.createIndexes(indexes);
      } catch (error) {
        if ((error as MongoServerError).code === MONGO_ERROR_CODE_INDEX_KEY_SPECS_CONFLICT) {
          logger.info(`Indexes on MongoDB collection ${collectionName} seem to have changes. Dropping old ones.`);
          await collection.dropIndexes();
          logger.info(`Creating ${indexes.length} indexes on MongoDB collection ${collectionName}`);
          await collection.createIndexes(indexes);
        } else {
          throw error;
        }
      }
    }
  }

  [getDisposalInfo]() {
    return {
      priority: DISPOSAL_PRIORITY.storage,
      dispose: async () => {
        logger.info('Closing MongoDB connection');
        await this._mongoClient!.close();
        logger.info('MongoDB connection closed');
      }
    };
  }

  async runMigrationScripts() {
    const umzug = await this._generateUmzug();
    await umzug.up();
  }

  async _generateUmzug() {
    const migrationsDirectory = appPaths.migrationsDir;
    const directoryEntries = await readdir(path.resolve(migrationsDirectory), { withFileTypes: true });

    const allPossibleMigrationFiles = directoryEntries
      .filter(obj => obj.isFile())
      .map(file => path.resolve(migrationsDirectory, file.name));

    const migrationFileNames = allPossibleMigrationFiles
      .filter(fileName => MIGRATION_FILE_NAME_PATTERN.test(path.basename(fileName)))
      .sort(firstBy(fileName => path.basename(fileName)));

    const migrations = await Promise.all(
      migrationFileNames.map(async fileName => {
        const Migration: MigrationClass = (await import(url.pathToFileURL(fileName).href)).default;
        const instance = new Migration(this._db!, this._mongoClient!);
        instance.name = path.parse(fileName).name;
        return instance;
      })
    );

    const umzug = new Umzug({
      migrations,
      storage: new MongoDBStorage({ collection: this._db!.collection('migrations') }),
      logger
    });

    umzug.on('migrated', ({ name }) => {
      logger.info(`Finished migrating ${name}`);
    });

    return umzug;
  }

  static async create({ connectionString }: DatabaseOptions) {
    const database = new Database(connectionString);
    await database.connect();
    return database;
  }
}

export default Database;
