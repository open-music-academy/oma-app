import type { ApiClient } from '../harness/api-client.ts';
import type { TestUser } from '../fixture/types.ts';
import type { ClientRoom } from '../../src/ui/client-types.ts';
import { uniqueSuffix } from './actors.ts';
import { withDatabase } from '../harness/reset.ts';

// Creates a room through the API, owned by the user of the client.
export function createRoom(
  client: ApiClient,
  {
    name = `E2E Room ${uniqueSuffix()}`,
    isCollaborative = false,
    shortDescription = ''
  }: { name?: string; isCollaborative?: boolean; shortDescription?: string } = {}
) {
  return client.post<ClientRoom>(
    '/api/v1/rooms',
    {
      name,
      slug: `e2e-room-${uniqueSuffix()}`,
      isCollaborative,
      shortDescription
    },
    { expectedStatus: [200, 201] }
  );
}

// Adds members directly in the database (the UI flow with invitations is covered by the room tests).
export async function addRoomMembers(roomId: string, users: Pick<TestUser, '_id'>[]) {
  await withDatabase(db =>
    db
      .collection('rooms')
      .updateOne(
        { _id: roomId },
        { $push: { members: { $each: users.map(user => ({ userId: user._id, joinedOn: new Date() })) } } }
      )
  );
}

export function findRoomRecord(roomId: string) {
  return withDatabase(db => db.collection('rooms').findOne({ _id: roomId }));
}
