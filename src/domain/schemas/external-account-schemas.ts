import * as z from 'zod';
import { idOrKeySchema } from './shared-schemas.ts';

export const externalAccountDbSchema = z.strictObject({
  _id: idOrKeySchema,
  providerKey: z.string().min(1),
  externalUserId: z.string().min(1),
  userId: idOrKeySchema.nullable(),
  lastLoggedInOn: z.date(),
  expiresOn: z.date()
});

export type DbExternalAccount = z.infer<typeof externalAccountDbSchema>;
