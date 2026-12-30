import type { Collection } from 'mongodb';
import type { FavoriteType } from '../domain/constants.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import Database, { type Projected, type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import escapeStringRegexp from 'escape-string-regexp';
import { favoriteDBSchema, userDBSchema } from '../domain/schemas/user-schemas.ts';

const idAndDisplayNameProjection = {
  _id: 1,
  displayName: 1
};

export type IdAndDisplayName = Projected<DbUser, typeof idAndDisplayNameProjection>;

class UserStore {
  static dependencies = [Database];

  collection: Collection<DbUser>;

  constructor(db: Database) {
    this.collection = db.users;
  }

  getAllUsers() {
    return this.collection.find().toArray();
  }

  getAllUserIds({ session }: StoreOptions = {}) {
    return this.collection.distinct('_id', {}, { session });
  }

  getActiveUserBySearch(query: string, { session }: StoreOptions = {}) {
    const searchRegexp = `.*${escapeStringRegexp(query)}.*`;
    const searchCriteria = [
      { email: { $regex: searchRegexp, $options: 'i' } },
      { displayName: { $regex: searchRegexp, $options: 'i' } }
    ];

    return this.collection.find({ $and: [{ accountClosedOn: null, $or: searchCriteria }] }, { session }).toArray();
  }

  getActiveUsersIterator({ session }: StoreOptions = {}) {
    return this.collection.find({ accountClosedOn: null }, { session });
  }

  getAllCdnResourcesReferencedFromUsers() {
    return this.collection.distinct('cdnResources');
  }

  getAllUserIdsAndDisplayNames({ session }: StoreOptions = {}) {
    return this.collection.find<IdAndDisplayName>({}, { projection: idAndDisplayNameProjection, session }).toArray();
  }

  getAllUsersByReferencedCdnResourceName(cdnResourceName: string, { session }: StoreOptions = {}) {
    return this.collection
      .find<IdAndDisplayName>({ cdnResources: cdnResourceName }, { projection: idAndDisplayNameProjection, session })
      .toArray();
  }

  findUserByVerificationCode(verificationCode: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ verificationCode }, { session });
  }

  findActiveUserById(userId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: userId, accountClosedOn: null }, { session });
  }

  findActiveUserByEmail(email: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ email, accountClosedOn: null }, { session });
  }

  findActiveConfirmedUserByEmail(email: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ email, accountClosedOn: null, expiresOn: null }, { session });
  }

  getUserById(userId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: userId }, { session });
  }

  getUsersByIds(ids: string[], { session }: StoreOptions = {}) {
    return ids.length ? this.collection.find({ _id: { $in: ids } }, { session }).toArray() : Promise.resolve([]);
  }

  getFavoritesCount(favoriteItemId: string, { session }: StoreOptions = {}) {
    return this.collection.count({ 'favorites.id': favoriteItemId }, { session });
  }

  getUsersByEmailAddress(email: string, { session }: StoreOptions = {}) {
    return this.collection.find({ email }, { session }).toArray();
  }

  saveUser(user: DbUser, { session }: StoreOptions = {}) {
    validate(user, userDBSchema);
    return this.collection.replaceOne({ _id: user._id }, user, { session, upsert: true });
  }

  async updateUserLastLoggedInOn(
    { userId, lastLoggedInOn }: { userId: string; lastLoggedInOn: Date },
    { session }: StoreOptions = {}
  ) {
    const filter = { _id: userId };
    const update = { $set: { lastLoggedInOn } };
    const options = { session, returnDocument: 'after' as const };

    const value = await this.collection.findOneAndUpdate(filter, update, options);
    return value;
  }

  async updateUserUsedBytes(
    { userId, usedBytes }: { userId: string; usedBytes: number },
    { session }: StoreOptions = {}
  ) {
    const filter = { _id: userId };
    const update = { $set: { 'storage.usedBytes': usedBytes } };
    const options = { session, returnDocument: 'after' as const };

    const value = await this.collection.findOneAndUpdate(filter, update, options);
    return value;
  }

  addToUserFavorites(
    {
      userId,
      favoriteType,
      favoriteId,
      favoriteSetOn
    }: { userId: string; favoriteType: FavoriteType; favoriteId: string; favoriteSetOn: Date },
    { session }: StoreOptions = {}
  ) {
    const favorite = { type: favoriteType, id: favoriteId, setOn: favoriteSetOn };
    validate(favorite, favoriteDBSchema);
    return this.collection.updateOne({ _id: userId }, { $push: { favorites: favorite } }, { session });
  }

  removeFromUserFavorites(
    { userId, favoriteType, favoriteId }: { userId: string; favoriteType: FavoriteType; favoriteId: string },
    { session }: StoreOptions = {}
  ) {
    const filter = { type: favoriteType, id: favoriteId };
    return this.collection.updateOne({ _id: userId }, { $pull: { favorites: filter } }, { session });
  }

  addToUserHiddenRooms({ userId, roomId }: { userId: string; roomId: string }, { session }: StoreOptions = {}) {
    return this.collection.updateOne(
      { _id: userId },
      { $push: { 'dashboardSettings.rooms.hiddenRooms': roomId } },
      { session }
    );
  }

  removeFromUserHiddenRooms({ userId, roomId }: { userId: string; roomId: string }, { session }: StoreOptions = {}) {
    return this.collection.updateOne(
      { _id: userId },
      { $pull: { 'dashboardSettings.rooms.hiddenRooms': roomId } },
      { session }
    );
  }

  async checkUsersWithStoragePlanExistByStoragePlanId(storagePlanId: string, { session }: StoreOptions = {}) {
    const matchingUser = await this.collection.findOne({ 'storage.planId': storagePlanId }, { session });
    return !!matchingUser;
  }
}

export default UserStore;
