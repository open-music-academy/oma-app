import type { CronJob, JobContext } from '../job-types.ts';
import Logger from '../../../common/logger.ts';
import MailService from '../../mail-service.ts';
import NotificationService from '../../notification-service.ts';
import { EMAIL_NOTIFICATION_SENDER_CRON_PATTERN } from '../../../domain/constants.ts';

const logger = new Logger(import.meta.url);

export default class SendNotificationEmailsJob implements CronJob {
  static dependencies = [NotificationService, MailService];

  name: string;
  cronExpression: string;
  preventOverrun: boolean;
  notificationService: NotificationService;
  mailService: MailService;

  constructor(notificationService: NotificationService, mailService: MailService) {
    this.notificationService = notificationService;
    this.mailService = mailService;
    this.name = 'send-notification-emails';
    this.cronExpression = EMAIL_NOTIFICATION_SENDER_CRON_PATTERN;
    this.preventOverrun = true;
  }

  async process(context: JobContext) {
    let emailNotifications;

    try {
      emailNotifications = await this.notificationService.createEmailNotifications(context);
    } catch (error) {
      logger.error(error);
      return;
    }

    for (const emailNotification of emailNotifications) {
      if (context.cancellationRequested) {
        logger.info('Sending notification emails has been cancelled');
        return;
      }

      try {
        await this.mailService.sendNotificationReminderEmail(emailNotification);
      } catch (error) {
        logger.error(error);
      }
    }
  }
}
