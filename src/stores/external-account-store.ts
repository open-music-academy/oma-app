import type { Collection } from 'mongodb';
import type { DbExternalAccount } from '../domain/schemas/external-account-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import uniqueId from '../utils/unique-id.ts';
import { validate } from '../domain/validation.ts';
import { externalAccountDbSchema } from '../domain/schemas/external-account-schemas.ts';

class ExternalAccountStore {
  static dependencies = [Database];

  collection: Collection<DbExternalAccount>;

  constructor(db: Database) {
    this.collection = db.externalAccounts;
  }

  getAllExternalAccounts({ session }: StoreOptions = {}) {
    return this.collection.find({}, { session }).toArray();
  }

  saveExternalAccount(externalAccount: DbExternalAccount, { session }: StoreOptions = {}) {
    validate(externalAccount, externalAccountDbSchema);
    return this.collection.replaceOne({ _id: externalAccount._id }, externalAccount, { session, upsert: true });
  }

  deleteExternalAccount(externalAccountId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteOne({ _id: externalAccountId }, { session });
  }

  async createOrUpdateExternalAccountByProviderKeyAndExternalUserId(
    {
      providerKey,
      externalUserId,
      lastLoggedInOn,
      expiresOn
    }: { providerKey: string; externalUserId: string; lastLoggedInOn: Date; expiresOn: Date },
    { session }: StoreOptions = {}
  ) {
    const filter = { providerKey, externalUserId };

    const update = {
      $set: { lastLoggedInOn, expiresOn },
      $setOnInsert: { _id: uniqueId.create(), providerKey, externalUserId, userId: null }
    };

    const options = { session, upsert: true, returnDocument: 'after' as const };

    const value = await this.collection.findOneAndUpdate(filter, update, options);

    validate(value, externalAccountDbSchema);
    return value;
  }

  async updateExternalAccountUserId(
    { externalAccountId, userId }: { externalAccountId: string; userId: string | null },
    { session }: StoreOptions = {}
  ) {
    const filter = { _id: externalAccountId };
    const update = { $set: { userId } };
    const options = { session, returnDocument: 'after' as const };

    const value = await this.collection.findOneAndUpdate(filter, update, options);

    validate(value, externalAccountDbSchema);
    return value;
  }
}

export default ExternalAccountStore;
