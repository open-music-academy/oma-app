import * as z from 'zod';
import { commonMediaItemProperties, idOrKeySchema } from './shared-schemas.ts';

export const documentInputMediaItemDbSchema = z.strictObject({
  ...commonMediaItemProperties,
  roomId: idOrKeySchema,
  documentInputId: idOrKeySchema
});

export type DbDocumentInputMediaItem = z.infer<typeof documentInputMediaItemDbSchema>;
