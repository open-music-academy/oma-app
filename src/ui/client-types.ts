import type { Details } from 'express-useragent';
import type { DbDocument, DbDocumentRevision } from '../domain/schemas/document-schemas.ts';
import type { DocumentExtendedMetadata, DocumentMetadata, RoomDocumentMetadata } from '../stores/document-store.ts';
import type { ClientDocOrRevision } from '../services/client-data-mapping-service.ts';
import type ClientDataMappingService from '../services/client-data-mapping-service.ts';
import type DocumentRatingService from '../services/document-rating-service.ts';
import type { DbStoragePlan } from '../domain/schemas/storage-plan-schemas.ts';
import type requestUtils from '../utils/request-utils.ts';

/*
 * The data the components get from the server. The types are derived from what the server sends, and thereby from the
 * Zod schemas of the database: dates are ISO strings, and users are objects instead of IDs. Only types are imported
 * here, so nothing of the server gets into the bundle.
 */

/** What a method of the mapping service returns, without `null` for missing data */
type MappedBy<Method extends keyof ClientDataMappingService> = ClientDataMappingService[Method] extends (
  ...args: never[]
) => infer Result
  ? NonNullable<Awaited<Result>>
  : never;

export type { ClientUser } from '../services/client-data-mapping-service.ts';

/** The user who is logged in */
export type CurrentUser = MappedBy<'mapWebsiteUser'>;
export type PublicUser = MappedBy<'mapWebsitePublicUser'>;
export type AdminAreaUser = MappedBy<'mapUserForAdminArea'>;
export type AdminAreaExternalAccount = MappedBy<'mapExternalAccountForAdminArea'>;

export type ClientDocument = ClientDocOrRevision<DbDocument>;
export type ClientDocumentRevision = ClientDocOrRevision<DbDocumentRevision>;
export type ClientDocumentMetadata = ClientDocOrRevision<DocumentMetadata>;
export type ClientDocumentExtendedMetadata = ClientDocOrRevision<DocumentExtendedMetadata>;
export type ClientRoomDocumentMetadata = ClientDocOrRevision<RoomDocumentMetadata>;
export type { ClientDocumentSection } from '../services/client-data-mapping-service.ts';

export type ClientDocumentCategory = MappedBy<'mapDocumentCategory'>;
export type ClientDocumentComment = MappedBy<'mapDocumentComment'>;
export type ClientDocumentRating = Awaited<ReturnType<DocumentRatingService['getDocumentRatingByDocumentId']>>;

export type ClientDocumentInput = MappedBy<'mapDocumentInput'>;
export type ClientSectionInput = NonNullable<ClientDocumentInput['sections']>[string];
export type ClientSectionInputComment = ClientSectionInput['comments'][number];

export type ClientRoom = MappedBy<'mapRoom'>;
export type ClientRoomMember = ClientRoom['members'][number];
export type ClientRoomMessage = ClientRoom['messages'][number];
/** An invitation as the room's owner sees it */
export type ClientRoomInvitation = MappedBy<'mapRoomInvitations'>[number];
/** An invitation as the invited user sees it */
export type ClientOwnRoomInvitation = MappedBy<'mapUserOwnRoomInvitations'>;

export type ClientMediaLibraryItem = MappedBy<'mapMediaLibraryItem'>;
export type ClientMediaTrashItem = NonNullable<MappedBy<'mapMediaTrashItems'>[number]>;
export type ClientMediaLibraryItemUsage = MappedBy<'mapMediaLibraryItemUsage'>;
export type SingleRoomMediaOverview = MappedBy<'mapSingleRoomMediaOverview'>;
export type AllRoomMediaOverview = MappedBy<'mapAllRoomMediaOverview'>;
export type ClientRoomMediaItem = SingleRoomMediaOverview['roomStorage']['roomMediaItems'][number];
export type RoomMediaContext = { singleRoomMediaOverview: SingleRoomMediaOverview; isDeletionEnabled: boolean };
export type StoragePlan = DbStoragePlan;

export type SearchResult = MappedBy<'mapSearchableResults'>[number];

export type ClientNotificationGroup = MappedBy<'mapUserNotificationGroups'>[number];
export type ClientUserActivity = MappedBy<'mapUserActivities'>[number];
export type ClientFavorite = MappedBy<'mapUserFavorites'>[number];

export type ClientBatch = MappedBy<'mapBatch'>;
export type ClientTask = NonNullable<ClientBatch['tasks']>[number];

export type SamlIdentityProvider = MappedBy<'mapSamlIdentityProvider'>;

export type ClientRequest = Omit<ReturnType<typeof requestUtils.expressReqToRequest>, 'query' | 'useragent'> & {
  query: Record<string, string | undefined>;
  useragent: Details;
};

// The settings: the database accepts any value for them, so no schema describes them

export type SettingsDocument = { linkTitle?: string; documentId?: string };
export type SettingsLicense = { name: string; url: string };
export type SettingsAnnouncement = { text: string; type: string };
export type SettingsHomepagePresentation = {
  videoSourceUrl?: string;
  posterImageSourceUrl?: string;
  aboutDocumentId?: string;
};
export type SettingsHomepageTrustLogo = { logoUrl?: string; institutionUrl?: string };

/** Texts, documents or links per language */
type PerLanguage<T> = Record<string, T>;

export type Settings = {
  announcement?: SettingsAnnouncement;
  consentText?: PerLanguage<string>;
  dashboardHelpLinks?: Record<string, PerLanguage<SettingsDocument>>;
  documentCategoriesPage?: PerLanguage<SettingsDocument>;
  footerLinks?: PerLanguage<SettingsDocument[]>;
  helpPage?: PerLanguage<SettingsDocument>;
  homepageDocuments?: string[];
  homepagePresentation?: PerLanguage<SettingsHomepagePresentation>;
  homepageTags?: string[];
  homepageTrustLogos?: SettingsHomepageTrustLogo[];
  license?: SettingsLicense;
  // The help texts of each plugin; pages only get the languages they exist in
  pluginsHelpTexts?: Record<string, PerLanguage<string>>;
  pluginsHelpLanguages?: Record<string, string[]>;
  templateDocument?: { documentId?: string };
  termsPage?: PerLanguage<SettingsDocument>;
};

export type ClientPublicContext = NonNullable<ClientDocument['publicContext']>;
export type ClientRoomContext = NonNullable<ClientDocument['roomContext']>;

/** An input that is not saved yet, with the files to upload */
export type PendingDocumentInput = {
  sections: Record<string, ClientSectionInput>;
  pendingFileMap: Record<string, File>;
  pendingFilesSize?: number;
};

/** The metadata of a document that the metadata dialog changes */
export type DocumentMetadataEdit = Pick<ClientDocument, 'title' | 'shortDescription' | 'slug' | 'language' | 'tags'> &
  Partial<Pick<ClientDocument, 'publicContext' | 'roomContext' | 'cdnResources'>>;
