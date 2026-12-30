import type { Collection } from 'mongodb';
import type { DbContactRequest } from '../domain/schemas/contact-request-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { contactRequestDbSchema } from '../domain/schemas/contact-request-schemas.ts';

class ContactRequestStore {
  static dependencies = [Database];

  collection: Collection<DbContactRequest>;

  constructor(db: Database) {
    this.collection = db.contactRequests;
  }

  getContactRequestFromUserToUser(
    { fromUserId, toUserId }: { fromUserId: string; toUserId: string },
    { session }: StoreOptions = {}
  ) {
    return this.collection.findOne({ fromUserId, toUserId }, { session });
  }

  saveContactRequest(contactRequest: DbContactRequest, { session }: StoreOptions = {}) {
    validate(contactRequest, contactRequestDbSchema);
    return this.collection.replaceOne({ _id: contactRequest._id }, contactRequest, { session, upsert: true });
  }
}

export default ContactRequestStore;
