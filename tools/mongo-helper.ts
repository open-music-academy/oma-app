import type { Collection, Db, Filter } from 'mongodb';

export async function dropAllCollections(db: Db) {
  const collections = await db.collections();
  await Promise.all(
    collections.map(col => {
      console.log(`Dropping collection ${col.collectionName}`);
      return db.dropCollection(col.collectionName);
    })
  );
}

export function upsertItemById<T extends { _id: string }>(collection: Collection<T>, item: T) {
  return collection.replaceOne({ _id: item._id } as Filter<T>, item, { upsert: true });
}
