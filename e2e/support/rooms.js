import { uniqueSuffix } from './actors.js';
import { withDatabase } from '../harness/reset.js';

// Creates a room through the API, owned by the user of the client.
export function createRoom(
  client,
  { name = `E2E Room ${uniqueSuffix()}`, isCollaborative = false, shortDescription = '' } = {}
) {
  return client.post(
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
export async function addRoomMembers(roomId, users) {
  await withDatabase(db =>
    db
      .collection('rooms')
      .updateOne(
        { _id: roomId },
        { $push: { members: { $each: users.map(user => ({ userId: user._id, joinedOn: new Date() })) } } }
      )
  );
}

export function findRoomRecord(roomId) {
  return withDatabase(db => db.collection('rooms').findOne({ _id: roomId }));
}
