import * as z from 'zod';
import { commonMediaItemProperties, idOrKeySchema } from './shared-schemas.ts';
import { mediaLibraryItemDbSchema } from './media-library-item-schemas.js';

export const mediaTrashItemDbSchema = z.strictObject({
  ...commonMediaItemProperties,
  originalItem: mediaLibraryItemDbSchema
});

export const mediaTrashItemIdParamsOrBodySchema = z.strictObject({
  mediaTrashItemId: idOrKeySchema
});
