import type { Collection } from 'mongodb';
import type { DbDocumentCategory } from '../domain/schemas/document-category-schemas.ts';
import Database, { type Projected, type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { documentCategoryDbSchema } from '../domain/schemas/document-category-schemas.ts';

const cdnResourceUsageMetadataProjection = {
  _id: 1,
  name: 1
};

type CdnResourceUsageMetadata = Projected<DbDocumentCategory, typeof cdnResourceUsageMetadataProjection>;

class DocumentCategoryStore {
  static dependencies = [Database];

  collection: Collection<DbDocumentCategory>;

  constructor(db: Database) {
    this.collection = db.documentCategories;
  }

  findDocumentCategoryByName(name: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ name }, { session });
  }

  getAllDocumentCategories({ session }: StoreOptions = {}) {
    return this.collection.find({}, { session }).toArray();
  }

  getAllDocumentCategoryIds({ session }: StoreOptions = {}) {
    return this.collection.distinct('_id', {}, { session });
  }

  getAllCdnResourcesReferencedFromDocumentCategories() {
    return this.collection.distinct('cdnResources');
  }

  getAllDocumentCategoriesByReferencedCdnResourceName(cdnResourceName: string, { session }: StoreOptions = {}) {
    return this.collection
      .find<CdnResourceUsageMetadata>(
        { cdnResources: cdnResourceName },
        { projection: cdnResourceUsageMetadataProjection, session }
      )
      .toArray();
  }

  getDocumentCategoriesByDocumentId(documentId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ documentIds: documentId }, { session }).toArray();
  }

  getDocumentCategoryById(documentCategoryId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: documentCategoryId }, { session });
  }

  saveDocumentCategory(documentCategory: DbDocumentCategory, { session }: StoreOptions = {}) {
    validate(documentCategory, documentCategoryDbSchema);
    return this.collection.replaceOne({ _id: documentCategory._id }, documentCategory, { session, upsert: true });
  }

  deleteDocumentCategoryById(documentCategoryId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteOne({ _id: documentCategoryId }, { session });
  }
}

export default DocumentCategoryStore;
