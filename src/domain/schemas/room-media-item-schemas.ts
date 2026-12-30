import * as z from 'zod';
import { commonMediaItemProperties, idOrKeySchema } from './shared-schemas.ts';

export const roomMediaItemDbSchema = z.strictObject({
  ...commonMediaItemProperties,
  roomId: idOrKeySchema
});

export type DbRoomMediaItem = z.infer<typeof roomMediaItemDbSchema>;
