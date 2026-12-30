import * as z from 'zod';
import { commonMediaItemProperties, idOrKeySchema } from './shared-schemas.ts';
import { mediaLibraryItemDbSchema } from './media-library-item-schemas.ts';

export const mediaTrashItemDbSchema = z.strictObject({
  ...commonMediaItemProperties,
  originalItem: mediaLibraryItemDbSchema
});

export const mediaTrashItemIdParamsOrBodySchema = z.strictObject({
  mediaTrashItemId: idOrKeySchema
});

export type DbMediaTrashItem = z.infer<typeof mediaTrashItemDbSchema>;
