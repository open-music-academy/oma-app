import type { Collection } from 'mongodb';
import type { DbSearchRequest } from '../domain/schemas/search-request-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { searchRequestDBSchema } from '../domain/schemas/search-request-schemas.ts';

const searchRequestsProjection = {
  expiresOn: 0
};

export type SearchRequest = Omit<DbSearchRequest, 'expiresOn'>;

class SearchRequestStore {
  static dependencies = [Database];

  collection: Collection<DbSearchRequest>;

  constructor(db: Database) {
    this.collection = db.searchRequests;
  }

  getAllSearchRequests({ session }: StoreOptions = {}) {
    return this.collection.find<SearchRequest>({}, { projection: searchRequestsProjection, session }).toArray();
  }

  saveSearchRequest(searchRequest: DbSearchRequest, { session }: StoreOptions = {}) {
    validate(searchRequest, searchRequestDBSchema);
    return this.collection.insertOne(searchRequest, { session });
  }
}

export default SearchRequestStore;
