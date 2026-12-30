import type { DbUser } from './domain/schemas/user-schemas.ts';
import type { DbRoom } from './domain/schemas/room-schemas.ts';
import type { SectionData } from './services/section-helper.ts';
import type { DocumentRevisionData } from './services/document-service.ts';
import type { NewDocumentInputSections } from './services/document-input-service.ts';
import type { DbDocumentComment } from './domain/schemas/document-comment-schemas.ts';
import type { DbDocumentCategory } from './domain/schemas/document-category-schemas.ts';
import type { UploadedFile } from './utils/storage-utils.ts';
import type { DbDocumentInputMediaItem } from './domain/schemas/document-input-media-item-schemas.ts';
import type {
  DbDocument,
  DbDocumentRevision,
  DbDocumentSection,
  PublicContext,
  RoomContext
} from './domain/schemas/document-schemas.ts';
import mime from 'mime';
import Cdn from './stores/cdn.ts';
import deepEqual from 'fast-deep-equal';
import Database from './stores/database.ts';
import uniqueId from './utils/unique-id.ts';
import urlUtils from './utils/url-utils.ts';
import UserStore from './stores/user-store.ts';
import { type Container, DISPOSAL_PRIORITY } from './common/di.ts';
import UserService from './services/user-service.ts';
import SettingService from './services/setting-service.ts';
import { getResourceType } from './utils/resource-utils.ts';
import DocumentService from './services/document-service.ts';
import { getDocumentInputMediaPath } from './utils/storage-utils.ts';
import DocumentInputService from './services/document-input-service.ts';
import GithubFlavoredMarkdown from './common/github-flavored-markdown.ts';
import DocumentCommentService from './services/document-comment-service.ts';
import DocumentCategoryService from './services/document-category-service.ts';
import { createDocumentInputUploadedFileName } from './utils/document-input-utils.ts';
import { APP_CONFIG } from './bootstrap/app-config.ts';
import { createContainer, disposeContainer } from './bootstrap/server-bootstrapper.ts';
import { CDN_URL_PREFIX, DEFAULT_CONTENT_TYPE, SAVE_USER_RESULT } from './domain/constants.ts';

async function purgeDatabase(db: Database) {
  const collections = await db._db!.collections();
  await Promise.all(collections.map(col => col.deleteMany({})));
}

export async function setupTestEnvironment() {
  const randomId = uniqueId.create().toLowerCase();

  const region = 'eu-central-1';
  const bucketName = `test-educandu-cdn-${randomId}`;

  // The values of the environment, then the application configuration of the tests: their own name, the plugins
  // the specs need, mails to all addresses, no AMB metadata
  const container = await createContainer(
    {
      appRootUrl: 'http://localhost:3000',
      // The unit tests' own MongoDB ("mongo-test" in dev-tools/tasks.ts). Connected directly, because the replica
      // set advertises the port inside the container, 27017, which outside is the development database's
      mongoConnectionString: `mongodb://root:rootpw@localhost:27018/test-educandu-db-${randomId}?directConnection=true&authSource=admin`,
      cdnEndpoint: 'http://localhost:9000',
      cdnRegion: region,
      cdnAccessKey: 'UVDXF41PYEAX0PXD8826',
      cdnSecretKey: 'SXtajmM3uahrQ1ALECh3Z3iKT76s2s5GBJlbQMZx',
      cdnBucketName: bucketName,
      cdnRootUrl: `http://localhost:9000/${bucketName}`,
      sessionSecret: 'd4340515fa834498b3ab1aba1e4d9013',
      sessionCookieName: 'SESSION_ID',
      consentCookieNamePrefix: 'CONSENT',
      uploadLiabilityCookieName: 'LIABILITY',
      announcementCookieNamePrefix: 'ANNOUNCEMENT',
      emailSenderAddress: 'educandu-test-app@test.com',
      smtpOptions: 'smtp://localhost:8025/?ignoreTLS=true',
      disableScheduling: true,
      ambApiKey: 'test'
    },
    {
      ...APP_CONFIG,
      appName: 'test',
      emailAddressIgnorePattern: null as unknown as string,
      ambMetadata: {} as (typeof APP_CONFIG)['ambMetadata'],
      plugins: [
        'markdown',
        'markdown-with-image',
        'image',
        'catalog',
        'annotation',
        'audio',
        'video',
        'table',
        'pdf-viewer',
        'table-of-contents',
        'matching-cards',
        'diagram-net',
        'iframe',
        'abc-notation',
        'music-xml-viewer',
        'quick-tester',
        'ear-training',
        'audio-waveform',
        'media-slideshow',
        'interactive-media',
        'multitrack-media',
        'media-analysis'
      ]
    }
  );

  // Fake the whole CDN for tests:
  container.registerInstance<unknown>(Cdn, {
    uploadObject: () => Promise.resolve(),
    moveObject: () => Promise.resolve(),
    deleteObject: () => Promise.resolve(),
    ensureDirectory: () => Promise.resolve(),
    deleteDirectory: () => Promise.resolve(),
    getDisposalInfo: () => ({
      priority: DISPOSAL_PRIORITY.storage,
      dispose: () => Promise.resolve()
    })
  });

  // Run the DB check in order to create all collections and indexes:
  const db = container.get(Database);
  await db.checkDb();

  return container;
}

export async function pruneTestEnvironment(container: Container) {
  return Promise.all([await purgeDatabase(container.get(Database))]);
}

export async function destroyTestEnvironment(container: Container) {
  const db = container.get(Database);

  await db._db!.dropDatabase();
  await disposeContainer(container);
}

export async function createTestUser(
  container: Container,
  { email, password, displayName, ...otherUserValues }: Partial<DbUser> & { password?: string } = {}
): Promise<DbUser> {
  const userStore = container.get(UserStore);
  const userService = container.get(UserService);
  const gfm = container.get(GithubFlavoredMarkdown);

  const { result, user } = await userService.createUser({
    email: email || 'test@test@com',
    password: password || 'test',
    displayName: displayName || 'Testibus',
    verified: true
  });

  if (result !== SAVE_USER_RESULT.success) {
    throw new Error(JSON.stringify({ result, email, password, displayName }));
  }

  const updatedUser: DbUser = { ...user!, ...otherUserValues };
  updatedUser.cdnResources = gfm.extractCdnResources(updatedUser.profileOverview || '');

  if (!deepEqual(updatedUser, user)) {
    await userStore.saveUser(updatedUser);
  }

  return updatedUser;
}

export async function updateTestUser(container: Container, user: DbUser) {
  const userStore = container.get(UserStore);
  await userStore.saveUser(user);
}

export async function createTestRoom(container: Container, roomValues: Partial<DbRoom> = {}): Promise<DbRoom> {
  const db = container.get(Database);
  const gfm = container.get(GithubFlavoredMarkdown);

  const now = new Date();
  const creatorAndOwner = uniqueId.create();

  const room = {
    _id: roomValues._id || uniqueId.create(),
    slug: roomValues.slug || '',
    name: roomValues.name || 'my-room',
    shortDescription: roomValues.shortDescription || '',
    isCollaborative: roomValues.isCollaborative || false,
    ownedBy: roomValues.ownedBy || creatorAndOwner,
    createdBy: roomValues.createdBy || creatorAndOwner,
    createdOn: roomValues.createdOn || now,
    updatedOn: roomValues.updatedOn || now,
    overview: roomValues.overview || '',
    cdnResources: gfm.extractCdnResources(roomValues.overview || ''),
    members: roomValues.members || [],
    messages: roomValues.messages || [],
    documents: roomValues.documents || []
  };
  await db.rooms.insertOne(room);
  return room;
}

export function createTestDocumentComment(
  container: Container,
  user: DbUser,
  data?: Partial<Pick<DbDocumentComment, 'documentId' | 'topic' | 'text'>>
) {
  const documentCommentService = container.get(DocumentCommentService);

  return documentCommentService.createDocumentComment({
    data: {
      documentId: uniqueId.create(),
      topic: 'Test comment topic',
      text: 'Test comment text',
      ...data
    },
    user
  });
}

export function createTestDocumentCategory(
  container: Container,
  user: DbUser,
  data?: Partial<Pick<DbDocumentCategory, 'name' | 'iconUrl' | 'description'>>
) {
  const documentCategoryService = container.get(DocumentCategoryService);

  return documentCategoryService.createDocumentCategory({
    name: 'Test Category',
    iconUrl: '',
    description: '',
    ...data,
    user
  });
}

export function createTestDocumentInput(
  container: Container,
  user: DbUser,
  data: { documentId: string; documentRevisionId: string; sections: NewDocumentInputSections }
) {
  const documentInputService = container.get(DocumentInputService);

  const files = Object.entries(data.sections).flatMap(([sectionKey, section]) =>
    section.files.map(sectionFile => ({
      originalname: createDocumentInputUploadedFileName(sectionKey, sectionFile.key),
      size: 1024,
      path: '/test.jpg'
    }))
  ) as unknown as UploadedFile[];

  return documentInputService.createDocumentInput({
    documentId: data.documentId,
    documentRevisionId: data.documentRevisionId,
    sections: data.sections,
    files,
    user,
    silentCreation: true
  });
}

export async function createTestDocumentInputMediaItem(
  container: Container,
  user: DbUser,
  data: Partial<DbDocumentInputMediaItem>
): Promise<DbDocumentInputMediaItem> {
  const now = new Date();
  const db = container.get(Database);

  const roomId = data.roomId || uniqueId.create();
  const documentInputId = data.documentInputId || uniqueId.create();
  const url =
    data.url
    || `${CDN_URL_PREFIX}${urlUtils.concatParts(getDocumentInputMediaPath({ roomId, documentInputId }), `${uniqueId.create()}.txt`)}`;
  const newItem = {
    _id: uniqueId.create(),
    roomId,
    documentInputId,
    resourceType: data.resourceType || getResourceType(url),
    contentType: data.contentType || mime.getType(url) || DEFAULT_CONTENT_TYPE,
    size: data.size || 1,
    createdBy: data.createdBy || user._id,
    createdOn: data.createdOn || now,
    url,
    name: data.name || urlUtils.getFileName(url)
  };

  await db.documentInputMediaItems.insertOne(newItem);
  return newItem;
}

// The document contexts may be given in part, the rest gets the default values
type TestDocumentData = Omit<DocumentRevisionData, 'publicContext' | 'roomContext'> & {
  publicContext?: Partial<PublicContext> | null;
  roomContext?: Partial<RoomContext> | null;
};

export function createTestDocument(container: Container, user: DbUser, data: TestDocumentData): Promise<DbDocument> {
  const documentService = container.get(DocumentService);

  return documentService.createDocument({
    data: {
      ...data,
      title: data.title ?? 'Title',
      shortDescription: data.shortDescription ?? 'Description',
      slug: data.slug ?? 'my-doc',
      language: data.language ?? 'en',
      publicContext: data.roomId
        ? null
        : {
            allowedEditors: [],
            protected: false,
            archived: false,
            verified: false,
            review: '',
            ...data.publicContext
          },
      roomContext: data.roomId
        ? {
            draft: false,
            inputSubmittingDisabled: false,
            ...data.roomContext
          }
        : null
    },
    user,
    silentCreation: true
  });
}

export function updateTestDocument({
  container,
  documentId,
  user,
  data
}: {
  container: Container;
  documentId: string;
  user: DbUser;
  data: DocumentRevisionData;
}) {
  const documentService = container.get(DocumentService);
  return documentService.updateDocument({ documentId, user, data, silentUpdate: true });
}

export function hardDeletePrivateTestDocument({
  container,
  documentId,
  user
}: {
  container: Container;
  documentId: string;
  user: DbUser;
}) {
  const documentService = container.get(DocumentService);
  return documentService.hardDeletePrivateDocument({ documentId, user });
}

type TestRevisionData = Omit<TestDocumentData, 'sections'> & { sections?: Partial<SectionData>[] };

export async function createTestRevisions(
  container: Container,
  user: DbUser,
  revisions: TestRevisionData[]
): Promise<DbDocumentRevision[]> {
  const documentService = container.get(DocumentService);
  let lastCreatedDocument: DbDocument | null = null;

  for (const revision of revisions) {
    const data = {
      title: revision.title ?? lastCreatedDocument?.title ?? 'Title',
      shortDescription: revision.shortDescription ?? lastCreatedDocument?.shortDescription ?? 'Description',
      slug: revision.slug ?? lastCreatedDocument?.slug ?? 'my-doc',
      language: revision.language ?? lastCreatedDocument?.language ?? 'en',
      sections: (revision.sections ?? lastCreatedDocument?.sections ?? []).map(s => ({
        key: s.key ?? uniqueId.create(),
        type: s.type ?? 'markdown',
        content: s.content ?? {}
      })),
      roomId: revision.roomId,
      publicContext: revision.roomId
        ? null
        : {
            allowedEditors: [],
            protected: false,
            archived: false,
            verified: false,
            review: '',
            ...revision.publicContext
          },
      roomContext: revision.roomId
        ? {
            draft: false,
            ...revision.roomContext
          }
        : null
    } as DocumentRevisionData;

    lastCreatedDocument = lastCreatedDocument
      ? await documentService.updateDocument({ documentId: lastCreatedDocument._id, data, user, silentUpdate: true })
      : await documentService.createDocument({ data, user, silentCreation: true });
  }

  return lastCreatedDocument ? documentService.getAllDocumentRevisionsByDocumentId(lastCreatedDocument._id) : [];
}

// The type stays null when a test does not need one
export function createTestSection(data: Partial<DbDocumentSection> = {}) {
  return {
    revision: uniqueId.create(),
    key: uniqueId.create(),
    deletedOn: null,
    deletedBy: null,
    deletedBecause: null,
    type: null,
    content: null,
    ...data
  } as DbDocumentSection;
}

export async function createTestSetting(container: Container, { name, value }: { name: string; value: unknown }) {
  const settingService = container.get(SettingService);

  const settings = await settingService.getAllSettings();
  settings[name] = value;

  return settingService.saveSettings(settings);
}
