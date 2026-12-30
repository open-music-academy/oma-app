import type { Collection } from 'mongodb';
import type { DbRoomMediaItem } from '../domain/schemas/room-media-item-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { roomMediaItemDbSchema } from '../domain/schemas/room-media-item-schemas.ts';

class RoomMediaItemStore {
  static dependencies = [Database];

  collection: Collection<DbRoomMediaItem>;

  constructor(db: Database) {
    this.collection = db.roomMediaItems;
  }

  getRoomMediaItemById(roomMediaItemId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: roomMediaItemId }, { session });
  }

  getAllRoomMediaItemsByRoomId(roomId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ roomId }, { session }).toArray();
  }

  async insertRoomMediaItem(roomMediaItem: DbRoomMediaItem, { session }: StoreOptions = {}) {
    validate(roomMediaItem, roomMediaItemDbSchema);
    await this.collection.insertOne(roomMediaItem, { session });
    return roomMediaItem;
  }

  async deleteRoomMediaItem(roomMediaItemId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteOne({ _id: roomMediaItemId }, { session });
  }

  async deleteRoomMediaItemsByRoomId(roomId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteMany({ roomId }, { session });
  }
}

export default RoomMediaItemStore;
