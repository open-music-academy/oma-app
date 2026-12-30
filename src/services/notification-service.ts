import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { JobContext } from './scheduling/job-types.ts';
import { firstBy } from 'thenby';
import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek.js';
import Logger from '../common/logger.ts';
import UserStore from '../stores/user-store.ts';
import notificationUtils from '../utils/notification-utils.ts';
import NotificationStore from '../stores/notification-store.ts';
import {
  EMAIL_NOTIFICATION_FREQUENCY,
  EMAIL_NOTIFICATION_DUE_DAY_OF_MONTH,
  EMAIL_NOTIFICATION_DUE_DAY_OF_WEEK
} from '../domain/constants.ts';

dayjs.extend(isoWeek);

const logger = new Logger(import.meta.url);

class NotificationService {
  static dependencies = [NotificationStore, UserStore];

  notificationStore: NotificationStore;
  userStore: UserStore;

  constructor(notificationStore: NotificationStore, userStore: UserStore) {
    this.notificationStore = notificationStore;
    this.userStore = userStore;
  }

  async getNotificationGroups({ user }: { user: DbUser }) {
    let notifications = await this.notificationStore.getNotificationsByNotifiedUserId(user._id);
    notifications = notifications.sort(firstBy(n => n.createdOn, 'desc'));
    return notificationUtils.groupNotifications(notifications);
  }

  async deleteUserNotificationsByIds({ user, notificationIds }: { user: DbUser; notificationIds: string[] }) {
    await this.notificationStore.deleteNotificationsByNotifiedUserIdAndNotificationIds(user._id, notificationIds);
  }

  async createEmailNotifications(context: JobContext) {
    const now = dayjs();
    const isDueDayOfWeek = now.isoWeekday() === EMAIL_NOTIFICATION_DUE_DAY_OF_WEEK;
    const isDueDayOfMonth = now.date() === EMAIL_NOTIFICATION_DUE_DAY_OF_MONTH;

    const userIterator = await this.userStore.getActiveUsersIterator();

    try {
      const emailNotifications = [];
      for await (const user of userIterator) {
        if (context.cancellationRequested) {
          logger.info('Sending notification emails has been cancelled');
          return [];
        }

        const isDueDayForUser =
          user.emailNotificationFrequency === EMAIL_NOTIFICATION_FREQUENCY.daily
          || (isDueDayOfWeek && user.emailNotificationFrequency === EMAIL_NOTIFICATION_FREQUENCY.weekly)
          || (isDueDayOfMonth && user.emailNotificationFrequency === EMAIL_NOTIFICATION_FREQUENCY.monthly);

        if (isDueDayForUser) {
          const notifications = await this.notificationStore.getNotificationsByNotifiedUserId(user._id);

          if (notifications.length) {
            const groupedNotifications = notificationUtils.groupNotifications(notifications);
            emailNotifications.push({ user, notificationsCount: groupedNotifications.length });
          }
        }
      }

      return emailNotifications;
    } finally {
      await userIterator.close();
    }
  }
}

export default NotificationService;
