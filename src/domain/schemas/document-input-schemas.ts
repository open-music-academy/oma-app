import * as z from 'zod';
import { idOrKeySchema } from './shared-schemas.ts';

const documentInputCommentSchema = z.strictObject({
  key: idOrKeySchema,
  createdOn: z.date(),
  createdBy: idOrKeySchema,
  deletedOn: z.date().nullish(),
  deletedBy: idOrKeySchema.nullish(),
  text: z.string().optional()
});

const sectionSchema = z.strictObject({
  data: z.looseObject({}).nullable(),
  files: z.array(
    z.strictObject({
      key: z.string().min(1),
      name: z.string().min(1),
      size: z.int().min(0),
      type: z.string().min(1),
      url: z.string().min(1)
    })
  ),
  comments: z.array(documentInputCommentSchema)
});

export const documentInputDbSchema = z.strictObject({
  _id: idOrKeySchema,
  documentId: idOrKeySchema,
  documentRevisionId: idOrKeySchema,
  createdOn: z.date(),
  createdBy: idOrKeySchema,
  updatedOn: z.date(),
  updatedBy: idOrKeySchema,
  sections: z.record(idOrKeySchema, sectionSchema).optional()
});

export const documentInputIdParamsOrQuerySchema = z.strictObject({
  documentInputId: idOrKeySchema
});

export const getDocumentInputsCreatedByUserParams = z.strictObject({
  userId: idOrKeySchema
});

export const getDocumentInputsByDocumentIdParams = z.strictObject({
  documentId: idOrKeySchema
});

export const getDocumentInputsByDocumentIdQuery = z.strictObject({
  createdByUserId: idOrKeySchema.optional()
});

export const getDocumentInputsByRoomIdParams = z.strictObject({
  roomId: idOrKeySchema
});

export const createDocumentInputDataBodySchema = z.strictObject({
  documentId: idOrKeySchema,
  documentRevisionId: idOrKeySchema,
  sections: z.record(idOrKeySchema, sectionSchema).optional()
});

export const createDocumentInputSectionCommentParams = z.strictObject({
  documentInputId: idOrKeySchema,
  sectionKey: idOrKeySchema
});

export const createDocumentInputSectionCommentBodySchema = z.strictObject({
  text: z.string().min(1)
});

export const deleteDocumentInputSectionCommentParams = z.strictObject({
  documentInputId: idOrKeySchema,
  sectionKey: idOrKeySchema
});

export const deleteDocumentInputSectionCommentBodySchema = z.strictObject({
  commentKey: idOrKeySchema
});

export const hardDeleteDocumentInputBodySchema = z.strictObject({
  documentInputId: idOrKeySchema
});

export const getAuthorizeResourcesAccessParamsSchema = z.strictObject({
  documentInputId: idOrKeySchema
});

export type DbDocumentInput = z.infer<typeof documentInputDbSchema>;
export type DbDocumentInputComment = z.infer<typeof documentInputCommentSchema>;
