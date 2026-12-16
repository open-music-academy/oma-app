import * as z from 'zod';
import { idOrKeySchema } from './shared-schemas.ts';
import { NOTIFICATION_REASON } from '../constants.js';
import { createSchemaWithEventParams } from './event-schemas.js';

export const notificationDbSchema = createSchemaWithEventParams({
  typeKey: 'eventType',
  paramsKey: 'eventParams',
  otherProperties: {
    _id: idOrKeySchema,
    notifiedUserId: idOrKeySchema,
    eventId: idOrKeySchema,
    reasons: z.array(z.enum(NOTIFICATION_REASON)),
    createdOn: z.date(),
    expiresOn: z.date()
  }
});

export const deleteNotificationsBodySchema = z.strictObject({
  notificationIds: z.array(idOrKeySchema)
});
