import type { CollectionSpec } from '../database.ts';

const collectionSpec: CollectionSpec = {
  name: 'mediaTrashItems',
  indexes: [
    {
      name: '_idx_createdOn_',
      key: { createdOn: -1 }
    }
  ]
};

export default collectionSpec;
