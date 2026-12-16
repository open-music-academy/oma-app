import * as z from 'zod';
import { MAX_SEARCH_QUERY_LENGTH } from '../constants.js';
import { trimmedStringSchema } from './shared-schemas.ts';

export const getSearchQuerySchema = z.strictObject({
  query: trimmedStringSchema.min(1).max(MAX_SEARCH_QUERY_LENGTH),
  tags: trimmedStringSchema.optional(),
  type: z.string().min(1).optional(),
  text: trimmedStringSchema.optional(),
  sorting: trimmedStringSchema.min(1).optional(),
  direction: trimmedStringSchema.min(1).optional(),
  page: trimmedStringSchema.min(1).optional(),
  pageSize: trimmedStringSchema.min(1).optional()
});
