import routes from '../utils/routes.ts';
import urlUtils from '../utils/url-utils.ts';
import cloneDeep from '../utils/clone-deep.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import UserStore from '../stores/user-store.ts';
import SettingStore from '../stores/setting-store.ts';
import DocumentStore from '../stores/document-store.ts';
import ServerConfig from '../bootstrap/server-config.ts';
import { extractUserIdsFromDocsOrRevisions } from '../domain/data-extractors.ts';

const defaultMetadata: Record<string, unknown> = {
  '@context': [
    'https://w3id.org/kim/amb/context.jsonld',
    {
      '@language': 'de'
    }
  ],
  'type': ['LearningResource', 'WebContent', 'Article'],
  'isAccessibleForFree': true,
  'learningResourceType': [
    {
      id: 'https://w3id.org/kim/hcrt/web_page',
      prefLabel: {
        de: 'Webseite',
        en: 'Web page'
      }
    }
  ],
  'publisher': [
    {
      type: 'Organization',
      name: 'educandu'
    }
  ]
};

class AmbService {
  static dependencies = [ServerConfig, DocumentStore, UserStore, SettingStore];

  userStore: UserStore;
  serverConfig: ServerConfig;
  documentStore: DocumentStore;
  settingStore: SettingStore;

  constructor(
    serverConfig: ServerConfig,
    documentStore: DocumentStore,
    userStore: UserStore,
    settingStore: SettingStore
  ) {
    this.userStore = userStore;
    this.serverConfig = serverConfig;
    this.documentStore = documentStore;
    this.settingStore = settingStore;
  }

  async getDocumentsAmbMetadata({ origin }: { origin: string }) {
    const docs = await this.documentStore.getPublicNonArchivedTaggedDocumentsExtendedMetadata();

    const userIds = extractUserIdsFromDocsOrRevisions(docs);
    const userObjects = await this.userStore.getUsersByIds(userIds);
    const userMap = userObjects.reduce<Record<string, DbUser>>((map, user) => ({ ...map, [user._id]: user }), {});

    const allSettings = await this.settingStore.getAllSettings();
    const licenseSetting = allSettings.find(setting => setting._id === 'license');
    const licenseUrl = (licenseSetting?.value as { url?: string } | undefined)?.url || null;

    return docs.map(doc => {
      const createdByUser = userMap[doc.createdBy];
      const contributorUsers = doc.contributors.map(contributorId => userMap[contributorId]);
      const result = cloneDeep(defaultMetadata);

      result.id = urlUtils.concatParts(origin, routes.getDocUrl({ id: doc._id }));
      result.name = doc.title;
      result.creator = [{ type: 'Person', name: createdByUser.displayName }];
      result.contributor = contributorUsers.map(user => ({ type: 'Person', name: user.displayName }));
      result.description = doc.shortDescription;
      result.keywords = doc.tags;
      if (licenseUrl) {
        result.license = { id: licenseUrl };
      }
      result.dateCreated = doc.createdOn.toISOString();
      result.datePublished = doc.createdOn.toISOString();
      result.inLanguage = [doc.language];

      if (this.serverConfig.ambConfig?.publisher) {
        result.publisher = this.serverConfig.ambConfig.publisher;
      }
      if (this.serverConfig.ambConfig?.image) {
        result.image = urlUtils.ensureIsFullyQualifiedUrl(this.serverConfig.ambConfig.image, origin);
      }
      if (this.serverConfig.ambConfig?.about) {
        result.about = this.serverConfig.ambConfig.about;
      }

      return result;
    });
  }
}

export default AmbService;
