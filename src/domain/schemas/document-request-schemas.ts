import * as z from 'zod';
import { DAY_OF_WEEK } from '../constants.ts';
import { idOrKeySchema } from './shared-schemas.ts';
import { dateToNumericDay } from '../../utils/date-utils.js';

const MIN_DAY_NUMBER = dateToNumericDay(new Date('0000-01-01T00:00:00.000Z'));
const MAX_DAY_NUMBER = dateToNumericDay(new Date('2999-12-31T23:59:59.999Z'));

export const documentRequestDbInsertSchema = z.strictObject({
  documentId: idOrKeySchema,
  day: z.int().min(MIN_DAY_NUMBER).max(MAX_DAY_NUMBER),
  dayOfWeek: z.enum(DAY_OF_WEEK),
  totalCount: z.int().min(0),
  readCount: z.int().min(0),
  writeCount: z.int().min(0),
  anonymousCount: z.int().min(0),
  loggedInCount: z.int().min(0),
  expiresOn: z.date()
});

export type DbDocumentRequest = z.infer<typeof documentRequestDbInsertSchema>;
