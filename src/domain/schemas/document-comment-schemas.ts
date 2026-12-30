import * as z from 'zod';
import { idOrKeySchema } from './shared-schemas.ts';
import { maxDocumentCommentTextLength, maxDocumentCommentTopicLength } from '../validation-constants.ts';

export const putDocumentCommentBodySchema = z.strictObject({
  documentId: idOrKeySchema,
  topic: z.string().min(1),
  text: z.string().min(1)
});

export const postDocumentCommentsTopicBodySchema = z.strictObject({
  documentId: idOrKeySchema,
  oldTopic: z.string().min(1),
  newTopic: z.string().min(1)
});

export const documentCommentIdParamsOrQuerySchema = z.strictObject({
  documentCommentId: idOrKeySchema
});

export const documentCommentDBSchema = z.strictObject({
  _id: idOrKeySchema,
  documentId: idOrKeySchema,
  createdOn: z.date(),
  createdBy: idOrKeySchema,
  deletedOn: z.date().nullish(),
  deletedBy: idOrKeySchema.nullish(),
  topic: z.string().min(1).max(maxDocumentCommentTopicLength),
  text: z.string().max(maxDocumentCommentTextLength).optional()
});

export type DbDocumentComment = z.infer<typeof documentCommentDBSchema>;
