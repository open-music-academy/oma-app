import type { CollectionSpec } from '../database.ts';

const collectionSpec: CollectionSpec = {
  name: 'sessions',
  indexes: [
    {
      name: '_idx_expires_',
      key: { expires: 1 },
      expireAfterSeconds: 0
    }
  ]
};

export default collectionSpec;
