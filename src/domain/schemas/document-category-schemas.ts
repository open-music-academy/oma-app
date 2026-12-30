import * as z from 'zod';
import { idOrKeySchema } from './shared-schemas.ts';
import { maxDocumentCategoryNameLength } from '../validation-constants.ts';

export const getDocumentCategoryPageParamsSchema = z.looseObject({
  documentCategoryId: idOrKeySchema
});

export const documentCategoryDbSchema = z.strictObject({
  _id: idOrKeySchema,
  name: z.string().min(1).max(maxDocumentCategoryNameLength),
  iconUrl: z.string(),
  description: z.string(),
  createdOn: z.date(),
  createdBy: idOrKeySchema,
  updatedOn: z.date(),
  updatedBy: idOrKeySchema,
  documentIds: z.array(idOrKeySchema),
  cdnResources: z.array(z.string().min(1))
});

export const documentCategoryIdParamsSchema = z.strictObject({
  documentCategoryId: idOrKeySchema
});

export const postDocumentCategoryBodySchema = z.strictObject({
  name: z.string().min(1),
  iconUrl: z.string(),
  description: z.string()
});

export const patchDocumentCategoryDocumentsBodySchema = z.strictObject({
  documentIds: z.array(idOrKeySchema)
});

export type DbDocumentCategory = z.infer<typeof documentCategoryDbSchema>;
