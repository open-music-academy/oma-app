import type { UserKey } from './users.ts';
import type { MediaKey, RoomMediaKey } from './media.ts';
import type { Role } from '../../src/domain/constants.ts';
import type { getHomepageSettings } from './settings.ts';
import type {
  DbDocument,
  DbDocumentSection,
  PublicContext,
  RoomContext
} from '../../src/domain/schemas/document-schemas.ts';

// The parts of a user that the tests need: to log in, to find their name on a page and in the database
export type TestUser = {
  _id: string;
  email: string;
  password: string;
  displayName: string;
  role: Role;
};

export type FixtureUser = TestUser & { key: UserKey };

export type FixtureFile = {
  _id: string;
  name: string;
  url: string;
  portableUrl: string;
};

export type FixtureMediaItem = FixtureFile & {
  contentType: string;
  tags: string[];
  description: string;
};

export type FixtureDocument = Pick<DbDocument, '_id' | 'slug' | 'title' | 'roomId'> & {
  sections: Pick<DbDocumentSection, 'key' | 'type'>[];
};

export type FixtureCategory = {
  _id: string;
  name: string;
  documents: string[];
};

export type RoomKey = 'private' | 'collaborative';

export type FixtureRoom = {
  _id: string;
  slug: string;
  name: string;
  owner: UserKey;
  members: UserKey[];
  isCollaborative: boolean;
};

// What the definitions of documents and settings can refer to. It is filled while the seed runs, in the order in
// which seed() creates the data.
export type SeedContext = {
  users: Record<UserKey, FixtureUser>;
  media: Record<MediaKey, FixtureMediaItem>;
  roomMedia: { private: Record<RoomMediaKey, FixtureFile> };
  documents: Record<string, FixtureDocument>;
  categories: Record<string, FixtureCategory>;
  rooms: Record<RoomKey, FixtureRoom>;
};

// A section as the API expects it for a new or changed document
export type SectionDefinition = Pick<DbDocumentSection, 'key' | 'type' | 'content'>;

// The content of e2e/.state/fixture.json
export type Fixture = Omit<SeedContext, 'users'> & {
  users: SeedContext['users'] & { initialAdmin: Omit<TestUser, 'role'> & { key: string } };
  storagePlan: { _id: string; name: string };
  settings: ReturnType<typeof getHomepageSettings>;
};

type DocumentDefinition = {
  key: string;
  createdBy: UserKey;
  data: Pick<DbDocument, 'title' | 'shortDescription' | 'slug' | 'language' | 'tags'> & {
    sections: SectionDefinition[];
  };
};

export type PublicDocumentDefinition = DocumentDefinition & { publicContext?: Partial<PublicContext> };

export type RoomDocumentDefinition = DocumentDefinition & { room: RoomKey; roomContext: RoomContext };
