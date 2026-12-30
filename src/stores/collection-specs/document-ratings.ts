import type { CollectionSpec } from '../database.ts';

const collectionSpec: CollectionSpec = {
  name: 'documentRatings',
  indexes: [
    {
      name: '_idx_documentId_',
      key: { documentId: 1 },
      unique: true
    }
  ]
};

export default collectionSpec;
