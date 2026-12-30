import type { Collection } from 'mongodb';
import type { DbNotification } from '../domain/schemas/notification-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { notificationDbSchema } from '../domain/schemas/notification-schemas.ts';

class NotificationStore {
  static dependencies = [Database];

  collection: Collection<DbNotification>;

  constructor(db: Database) {
    this.collection = db.notifications;
  }

  getNotificationsByNotifiedUserId(notifiedUserId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ notifiedUserId }, { session }).sort({ createdOn: 1 }).limit(1000).toArray();
  }

  async insertNotifications(notifications: DbNotification[], { session }: StoreOptions = {}) {
    notifications.forEach(notification => validate(notification, notificationDbSchema));
    await this.collection.insertMany(notifications, { session });
    return notifications;
  }

  async deleteNotificationsByNotifiedUserIdAndNotificationIds(
    notifiedUserId: string,
    notificationIds: string[],
    { session }: StoreOptions = {}
  ) {
    await this.collection.deleteMany({ _id: { $in: notificationIds }, notifiedUserId }, { session });
  }
}

export default NotificationStore;
