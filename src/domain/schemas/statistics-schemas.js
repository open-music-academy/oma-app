import * as z from 'zod';
import { idOrKeySchema, millisecondsStringSchema } from './shared-schemas.ts';

export const getTagDetailsParamsSchema = z.strictObject({
  tag: z.string().min(1)
});

export const getDocumentRequestsQuerySchema = z.strictObject({
  registeredFrom: millisecondsStringSchema.optional(),
  registeredUntil: millisecondsStringSchema.optional(),
  daysOfWeek: z
    .string()
    .regex(/^1?2?3?4?5?6?7?$/)
    .min(1)
    .optional()
});

export const getUserContributionsDetailsParamsSchema = z.strictObject({
  userId: idOrKeySchema
});

export const getUserContributionsQuerySchema = z.strictObject({
  contributedFrom: millisecondsStringSchema.optional(),
  contributedUntil: millisecondsStringSchema.optional()
});
