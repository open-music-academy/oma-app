import type { CollectionSpec } from '../database.ts';

const collectionSpec: CollectionSpec = {
  name: 'storagePlans',
  indexes: [
    {
      name: '_idx_name',
      key: { name: 1 },
      unique: true
    }
  ]
};

export default collectionSpec;
