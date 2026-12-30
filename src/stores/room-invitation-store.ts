import type { Collection } from 'mongodb';
import type { DbRoomInvitation } from '../domain/schemas/room-schemas.ts';
import Database, { type Projected, type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { roomInvitationDBSchema } from '../domain/schemas/room-schemas.ts';

const roomInvitationMetadataProjection = {
  _id: 1,
  email: 1,
  sentOn: 1,
  expiresOn: 1
};

export type RoomInvitationMetadata = Projected<DbRoomInvitation, typeof roomInvitationMetadataProjection>;

class RoomInvitationStore {
  static dependencies = [Database];

  collection: Collection<DbRoomInvitation>;

  constructor(db: Database) {
    this.collection = db.roomInvitations;
  }

  getRoomInvitationById(roomInvitationId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: roomInvitationId }, { session });
  }

  getRoomInvitationByToken(token: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ token }, { session });
  }

  getRoomInvitationByRoomIdAndEmail(
    { roomId, email }: { roomId: string; email: string },
    { session }: StoreOptions = {}
  ) {
    return this.collection.findOne({ roomId, email }, { session });
  }

  getRoomInvitationsByEmail(email: string, { session }: StoreOptions = {}) {
    return this.collection.find({ email }, { session }).toArray();
  }

  getRoomInvitationMetadataByRoomId(roomId: string, { session }: StoreOptions = {}) {
    return this.collection
      .find<RoomInvitationMetadata>({ roomId }, { session, projection: roomInvitationMetadataProjection })
      .toArray();
  }

  saveRoomInvitation(roomInvitation: DbRoomInvitation, { session }: StoreOptions = {}) {
    validate(roomInvitation, roomInvitationDBSchema);
    return this.collection.replaceOne({ _id: roomInvitation._id }, roomInvitation, { session, upsert: true });
  }

  deleteRoomInvitationById(roomInvitationId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteOne({ _id: roomInvitationId }, { session });
  }

  deleteRoomInvitationsByRoomId(roomId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteMany({ roomId }, { session });
  }
}

export default RoomInvitationStore;
