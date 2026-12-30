import * as z from 'zod';
import { idOrKeySchema } from './shared-schemas.ts';

export const getStoragePlansQuerySchema = z.strictObject({
  includeAssignedUserCount: z.enum(['true', 'false']).optional()
});

export const postStoragePlanBodySchema = z.strictObject({
  name: z.string().min(1),
  maxBytes: z.number().min(0).max(Number.MAX_SAFE_INTEGER)
});

export const patchOrDeleteStoragePlanParamsSchema = z.strictObject({
  storagePlanId: idOrKeySchema
});

export const patchStoragePlanBodySchema = z.strictObject({
  name: z.string().min(1),
  maxBytes: z.number().min(0).max(Number.MAX_SAFE_INTEGER)
});

export const storagePlanDBSchema = z.strictObject({
  _id: idOrKeySchema,
  name: z.string().min(1),
  maxBytes: z.number().min(0).max(Number.MAX_SAFE_INTEGER)
});

export type DbStoragePlan = z.infer<typeof storagePlanDBSchema>;
