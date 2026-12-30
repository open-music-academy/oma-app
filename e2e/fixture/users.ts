import type { FixtureUser } from './types.ts';
import type { Role } from '../../src/domain/constants.ts';
import { fixtureId } from './ids.ts';

// One user per role, plus the people of the room scenarios. All accounts are verified and active.
const userDefinitions = [
  { key: 'admin', displayName: 'E2E Admin', role: 'admin' },
  { key: 'maintainer', displayName: 'E2E Maintainer', role: 'maintainer' },
  { key: 'editor', displayName: 'E2E Editor', role: 'editor' },
  { key: 'accreditedAuthor', displayName: 'E2E Accredited Author', role: 'accredited-author' },
  { key: 'user', displayName: 'E2E User', role: 'user' },
  { key: 'roomOwner', displayName: 'E2E Room Owner', role: 'user' },
  { key: 'memberA', displayName: 'E2E Member A', role: 'user' },
  { key: 'memberB', displayName: 'E2E Member B', role: 'user' },
  { key: 'outsider', displayName: 'E2E Outsider', role: 'user' }
] as const satisfies { key: string; displayName: string; role: Role }[];

export type UserKey = (typeof userDefinitions)[number]['key'];

export const USERS = Object.fromEntries(
  userDefinitions.map(user => [
    user.key,
    {
      ...user,
      _id: fixtureId(`user-${user.key}`),
      email: `${user.key.toLowerCase()}@e2e.test`,
      password: `e2e-password-${user.key}`
    }
  ])
) as Record<UserKey, FixtureUser>;

// Users that get a storage plan, so they can upload files into rooms.
export const USERS_WITH_STORAGE_PLAN: UserKey[] = ['roomOwner', 'user', 'editor', 'admin'];
