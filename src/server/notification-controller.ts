import type { z } from 'zod';
import type { NextFunction, Request, Response, Router } from 'express';
import express from 'express';
import { validateBody } from '../domain/validation-middleware.ts';
import NotificationService from '../services/notification-service.ts';
import needsAuthentication from '../domain/needs-authentication-middleware.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { deleteNotificationsBodySchema } from '../domain/schemas/notification-schemas.ts';

const jsonParser = express.json();

class NotificationController {
  static dependencies = [NotificationService, ClientDataMappingService];

  notificationService: NotificationService;
  clientDataMappingService: ClientDataMappingService;

  constructor(notificationService: NotificationService, clientDataMappingService: ClientDataMappingService) {
    this.notificationService = notificationService;
    this.clientDataMappingService = clientDataMappingService;
  }

  async handleGetNotificationGroups(req: Request, res: Response) {
    const user = req.user!;
    const notificationGroups = await this.notificationService.getNotificationGroups({ user });
    const mappedNotificationGroups = await this.clientDataMappingService.mapUserNotificationGroups(
      notificationGroups,
      user
    );
    return res.send({ notificationGroups: mappedNotificationGroups });
  }

  async handleDeleteNotifications(
    req: Request<unknown, unknown, z.infer<typeof deleteNotificationsBodySchema>>,
    res: Response
  ) {
    const user = req.user!;
    const { notificationIds } = req.body;

    await this.notificationService.deleteUserNotificationsByIds({ user, notificationIds });
    const notificationGroups = await this.notificationService.getNotificationGroups({ user });
    const mappedNotificationGroups = await this.clientDataMappingService.mapUserNotificationGroups(
      notificationGroups,
      user
    );
    return res.send({ notificationGroups: mappedNotificationGroups });
  }

  async handleBeforePages(req: Request, _res: Response, next: NextFunction) {
    let notificationsCount;
    try {
      const { user } = req;
      if (user) {
        const notificationGroups = await this.notificationService.getNotificationGroups({ user });
        notificationsCount = notificationGroups.length;
      } else {
        notificationsCount = 0;
      }
    } catch {
      notificationsCount = 0;
    }

    req.notificationsCount = notificationsCount;

    next();
  }

  registerApi(router: Router) {
    router.get('/api/v1/notifications/groups', needsAuthentication(), (req, res) =>
      this.handleGetNotificationGroups(req, res)
    );

    router.delete(
      '/api/v1/notifications',
      needsAuthentication(),
      jsonParser,
      validateBody(deleteNotificationsBodySchema),
      (req, res) => this.handleDeleteNotifications(req, res)
    );
  }

  registerBeforePages(router: Router) {
    router.use((req, res, next) => this.handleBeforePages(req, res, next));
  }
}

export default NotificationController;
