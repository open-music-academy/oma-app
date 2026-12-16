import * as z from 'zod';
import { idOrKeySchema } from './shared-schemas.ts';

export const ratingParamsSchema = z.strictObject({
  documentId: idOrKeySchema
});

export const postRatingBodySchema = z.strictObject({
  value: z.int().min(1).max(5)
});
