import * as z from 'zod';
import { BATCH_TYPE } from '../constants.js';
import { idOrKeySchema } from './shared-schemas.ts';

export const batchIdParamsSchema = z.strictObject({
  batchId: idOrKeySchema
});

export const batchTypeParamsSchema = z.strictObject({
  batchType: z.enum(BATCH_TYPE)
});
