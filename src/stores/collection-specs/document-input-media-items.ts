import type { CollectionSpec } from '../database.ts';

const collectionSpec: CollectionSpec = {
  name: 'documentInputMediaItems',
  indexes: [
    {
      name: '_idx_roomId_',
      key: { roomId: 1 }
    },
    {
      name: '_idx_documentInputId_',
      key: { documentInputId: 1 }
    },
    {
      name: '_idx_url_',
      key: { url: 1 },
      unique: true
    }
  ]
};

export default collectionSpec;
