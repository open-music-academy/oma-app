import type { Collection } from 'mongodb';
import type {
  DbRoom,
  DbRoomContent,
  DbRoomMember,
  DbRoomMessage,
  DbRoomMetadata
} from '../domain/schemas/room-schemas.ts';
import Database, { type Projected, type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import {
  roomDBSchema,
  roomMemberDBSchema,
  roomMembersDBSchema,
  roomContentDBSchema,
  roomMetadataDBSchema,
  roomMessagesDBSchema,
  roomDocumentsDBSchema
} from '../domain/schemas/room-schemas.ts';

const cdnResourceUsageMetadataProjection = {
  _id: 1
};

type CdnResourceUsageMetadata = Projected<DbRoom, typeof cdnResourceUsageMetadataProjection>;

class RoomStore {
  static dependencies = [Database];

  collection: Collection<DbRoom>;

  constructor(db: Database) {
    this.collection = db.rooms;
  }

  getAllRoomIds({ session }: StoreOptions = {}) {
    return this.collection.distinct('_id', {}, { session });
  }

  getRoomById(roomId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: roomId }, { session });
  }

  getRoomsByIds(roomIds: string[], { session }: StoreOptions = {}) {
    return this.collection.find({ _id: { $in: roomIds } }, { session }).toArray();
  }

  getAllCdnResourcesReferencedFromRoomsMetadata() {
    return this.collection.distinct('cdnResources');
  }

  getAllRoomsByReferencedCdnResourceName(cdnResourceName: string, { session }: StoreOptions = {}) {
    return this.collection
      .find<CdnResourceUsageMetadata>(
        { cdnResources: cdnResourceName },
        { projection: cdnResourceUsageMetadataProjection, session }
      )
      .toArray();
  }

  deleteRoomById(roomId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteOne({ _id: roomId }, { session });
  }

  deleteRoomsMemberById(userId: string, { session }: StoreOptions = {}) {
    return this.collection.updateMany({}, { $pull: { members: { userId } } }, { session });
  }

  getRoomByIdAndOwnerUserId(
    { roomId, ownerUserId }: { roomId: string; ownerUserId: string },
    { session }: StoreOptions = {}
  ) {
    return this.collection.findOne({ _id: roomId, ownedBy: ownerUserId }, { session });
  }

  getRoomsByOwnerUserId(ownerUserId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ ownedBy: ownerUserId }, { session }).toArray();
  }

  getRoomByIdJoinedByUser({ roomId, userId }: { roomId: string; userId: string }, { session }: StoreOptions = {}) {
    return this.collection.findOne({ '_id': roomId, 'members.userId': userId }, { session });
  }

  getRoomsByOwnerOrCollaboratorUser({ userId }: { userId: string }, { session }: StoreOptions = {}) {
    return this.collection
      .find(
        {
          $or: [
            { ownedBy: userId },
            {
              $and: [{ isCollaborative: true }, { 'members.userId': userId }]
            }
          ]
        },
        { session }
      )
      .toArray();
  }

  getRoomsOwnedOrJoinedByUser(userId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ $or: [{ ownedBy: userId }, { 'members.userId': userId }] }, { session }).toArray();
  }

  getLatestRoomsCreatedByUser(userId: string, { session, limit }: StoreOptions & { limit?: number } = {}) {
    return this.collection
      .find({ createdBy: userId }, { session })
      .sort({ createdOn: -1 })
      .limit(limit || 0)
      .toArray();
  }

  getLatestRoomsUpdatedByUser(userId: string, { session, limit }: StoreOptions & { limit?: number } = {}) {
    return this.collection
      .find({ updatedBy: userId }, { session })
      .sort({ updatedOn: -1 })
      .limit(limit || 0)
      .toArray();
  }

  getLatestRoomsJoinedByUser(userId: string, { session, limit }: StoreOptions & { limit?: number } = {}) {
    return this.collection
      .find({ 'members.userId': userId }, { session })
      .sort({ 'members.joinedOn': -1 })
      .limit(limit || 0)
      .toArray();
  }

  appendRoomMember({ roomId, member }: { roomId: string; member: DbRoomMember }, { session }: StoreOptions = {}) {
    validate(member, roomMemberDBSchema);
    return this.collection.updateOne({ _id: roomId }, { $push: { members: member } }, { session });
  }

  updateRoomMetadata(roomId: string, metadata: DbRoomMetadata, { session }: StoreOptions = {}) {
    validate(metadata, roomMetadataDBSchema);
    return this.collection.updateOne({ _id: roomId }, { $set: { ...metadata } }, { session });
  }

  updateRoomContent(roomId: string, content: DbRoomContent, { session }: StoreOptions = {}) {
    validate(content, roomContentDBSchema);
    return this.collection.updateOne({ _id: roomId }, { $set: { ...content } }, { session });
  }

  updateRoomDocuments(roomId: string, documentIds: string[], { session }: StoreOptions = {}) {
    validate(documentIds, roomDocumentsDBSchema);
    return this.collection.updateOne({ _id: roomId }, { $set: { documents: documentIds } }, { session });
  }

  updateRoomMembers(roomId: string, members: DbRoomMember[], { session }: StoreOptions = {}) {
    validate({ members }, roomMembersDBSchema);
    return this.collection.updateOne({ _id: roomId }, { $set: { members } }, { session });
  }

  updateRoomMessages(roomId: string, messages: DbRoomMessage[], { session }: StoreOptions = {}) {
    validate({ messages }, roomMessagesDBSchema);
    return this.collection.updateOne({ _id: roomId }, { $set: { messages } }, { session });
  }

  saveRoom(room: DbRoom, { session }: StoreOptions = {}) {
    validate(room, roomDBSchema);
    return this.collection.replaceOne({ _id: room._id }, room, { session, upsert: true });
  }
}

export default RoomStore;
