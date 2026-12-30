import * as z from 'zod';
import { ObjectId } from 'mongodb';

export const searchRequestDBSchema = z.strictObject({
  _id: z.instanceof(ObjectId),
  query: z.string().min(1),
  documentMatchCount: z.number(),
  mediaLibraryItemMatchCount: z.number(),
  registeredOn: z.date(),
  expiresOn: z.date()
});

export type DbSearchRequest = z.infer<typeof searchRequestDBSchema>;
