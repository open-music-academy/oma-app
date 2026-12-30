import * as z from 'zod';
import { idOrKeySchema } from './shared-schemas.ts';

export const contactRequestDbSchema = z.strictObject({
  _id: idOrKeySchema,
  fromUserId: idOrKeySchema,
  toUserId: idOrKeySchema,
  contactEmailAddress: z.string().min(1),
  createdOn: z.date(),
  expiresOn: z.date()
});

export type DbContactRequest = z.infer<typeof contactRequestDbSchema>;
