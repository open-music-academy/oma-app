import type { CollectionSpec } from '../database.ts';

const collectionSpec: CollectionSpec = {
  name: 'searchRequests',
  indexes: [
    {
      name: '_idx_expiresOn_',
      key: { expiresOn: 1 },
      expireAfterSeconds: 0
    }
  ]
};

export default collectionSpec;
