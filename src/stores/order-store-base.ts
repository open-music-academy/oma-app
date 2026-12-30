import type { Collection } from 'mongodb';

export type DbOrder = {
  _id: string;
  seq: number;
};

class OrderStoreBase {
  collection: Collection<DbOrder>;
  orderKey: string;

  constructor(collection: Collection<DbOrder>, orderKey: string) {
    this.collection = collection;
    this.orderKey = orderKey;
  }

  async getNextOrder() {
    const query = { _id: this.orderKey };
    const update = { $inc: { seq: 1 } };
    const options = { upsert: true, returnDocument: 'after' } as const;
    const value = await this.collection.findOneAndUpdate(query, update, options);
    return value!.seq;
  }

  async getNextOrders(count: number) {
    const orders: number[] = [];

    for (let i = 0; i < count; i += 1) {
      orders.push(await this.getNextOrder());
    }

    return orders;
  }
}

export default OrderStoreBase;
