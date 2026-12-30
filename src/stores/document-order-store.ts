import Database from '../stores/database.ts';
import OrderStoreBase from '../stores/order-store-base.ts';

const DOCUMENT_ORDER_KEY = 'document-order';

class DocumentOrderStore extends OrderStoreBase {
  static dependencies = [Database];

  constructor(db: Database) {
    super(db.documentOrders, DOCUMENT_ORDER_KEY);
  }
}

export default DocumentOrderStore;
