import * as z from 'zod';
import { DOC_VIEW_QUERY_PARAM } from '../constants.ts';
import { anyRequiredValueSchema, idOrKeySchema, lowerCaseStringSchema, slugSchema } from './shared-schemas.ts';
import { maxDocumentRevisionCreatedBecauseLength, maxDocumentShortDescriptionLength } from '../validation-constants.ts';

const sectionSchema = z.strictObject({
  key: idOrKeySchema,
  type: z.string().min(1),
  content: z.looseObject({}).nullable()
});

export const getSearchableDocumentsTitlesQuerySchema = z.strictObject({
  query: z.string()
});

export const getPublicNonArchivedDocumentsByContributingUserParams = z.strictObject({
  userId: idOrKeySchema
});

export const getPublicNonArchivedDocumentsByContributingUserQuery = z.strictObject({
  createdOnly: z.enum(['false', 'true']).optional()
});

export const documentIdParamsOrQuerySchema = z.strictObject({
  documentId: idOrKeySchema
});

export const patchDocSectionsBodySchema = z.strictObject({
  sections: z.array(sectionSchema).optional(),
  revisionCreatedBecause: z.string().max(maxDocumentRevisionCreatedBecauseLength)
});

export const publicContextSchema = z.strictObject({
  allowedEditors: z.array(idOrKeySchema),
  protected: z.boolean(),
  archived: z.boolean(),
  archiveRedirectionDocumentId: z.union([idOrKeySchema, z.literal('')]).nullish(),
  verified: z.boolean(),
  review: z.string().nullable()
});

export const roomContextSchema = z.strictObject({
  draft: z.boolean(),
  inputSubmittingDisabled: z.boolean()
});

// Documents in a room have a room context, all others a public context
function createSchemaWithContexts<
  Shape extends { roomId: z.ZodType; publicContext: z.ZodType; roomContext: z.ZodType } & z.ZodRawShape
>(properties: Shape) {
  return z.strictObject(properties).refine(
    document => {
      const { roomId, publicContext, roomContext } = document as Record<string, unknown>;
      return roomId ? !!roomContext && !publicContext : !!publicContext && !roomContext;
    },
    {
      path: ['roomId'],
      error: 'Documents need a room context if they belong to a room, otherwise a public context'
    }
  );
}

export const createDocumentDataBodySchema = createSchemaWithContexts({
  title: z.string().min(1),
  shortDescription: z.string().max(maxDocumentShortDescriptionLength),
  slug: slugSchema,
  language: lowerCaseStringSchema,
  tags: z.array(z.string().min(1)),
  sections: z.array(sectionSchema).optional(),
  roomId: idOrKeySchema.nullable(),
  publicContext: publicContextSchema.nullish(),
  roomContext: roomContextSchema.nullish()
});

export const updateDocumentMetadataBodySchema = z.strictObject({
  metadata: z
    .strictObject({
      title: z.string().min(1),
      shortDescription: z.string().max(maxDocumentShortDescriptionLength),
      slug: slugSchema,
      language: lowerCaseStringSchema,
      tags: z.array(z.string().min(1)),
      publicContext: publicContextSchema.nullable(),
      roomContext: roomContextSchema.nullable()
    })
    .optional(),
  revisionCreatedBecause: z.string().max(maxDocumentRevisionCreatedBecauseLength)
});

export const publishDocumentBodySchema = z.strictObject({
  metadata: z
    .strictObject({
      title: z.string().min(1),
      shortDescription: z.string().max(maxDocumentShortDescriptionLength),
      slug: slugSchema,
      language: lowerCaseStringSchema,
      tags: z.array(z.string().min(1)),
      publicContext: publicContextSchema,
      roomContext: roomContextSchema.nullable()
    })
    .optional()
});

export const restoreRevisionBodySchema = z.strictObject({
  revisionId: idOrKeySchema,
  revisionRestoredBecause: z.string().max(maxDocumentRevisionCreatedBecauseLength)
});

export const hardDeleteSectionBodySchema = z.strictObject({
  documentId: idOrKeySchema,
  sectionKey: idOrKeySchema,
  sectionRevision: idOrKeySchema,
  reason: z.string().min(3),
  deleteAllRevisions: z.boolean()
});

export const hardDeletePrivateDocumentBodySchema = z.strictObject({
  documentId: idOrKeySchema
});

export const documentSectionDBSchema = z.strictObject({
  revision: idOrKeySchema,
  key: idOrKeySchema,
  deletedOn: z.date().nullable(),
  deletedBy: idOrKeySchema.nullable(),
  deletedBecause: z.string().min(1).nullable(),
  type: z.string().min(1),
  content: anyRequiredValueSchema
});

export const documentRevisionDBSchema = createSchemaWithContexts({
  _id: idOrKeySchema,
  documentId: idOrKeySchema,
  roomId: idOrKeySchema.nullable(),
  order: z.number(),
  createdOn: z.date(),
  createdBy: idOrKeySchema,
  createdBecause: z.string().max(maxDocumentRevisionCreatedBecauseLength),
  title: z.string().min(1),
  shortDescription: z.string().max(maxDocumentShortDescriptionLength),
  slug: slugSchema,
  language: lowerCaseStringSchema,
  sections: z.array(documentSectionDBSchema),
  restoredFrom: z.string().min(1).nullable(),
  tags: z.array(z.string().min(1)),
  searchTokens: z.array(z.string().min(1)),
  publicContext: publicContextSchema.nullish(),
  roomContext: roomContextSchema.nullish(),
  cdnResources: z.array(z.string().min(1))
});

export const documentDBSchema = createSchemaWithContexts({
  _id: idOrKeySchema,
  roomId: idOrKeySchema.nullable(),
  order: z.number(),
  revision: idOrKeySchema,
  createdOn: z.date(),
  createdBy: idOrKeySchema,
  updatedOn: z.date(),
  updatedBy: idOrKeySchema,
  title: z.string().min(1),
  shortDescription: z.string().max(maxDocumentShortDescriptionLength),
  slug: slugSchema,
  language: lowerCaseStringSchema,
  sections: z.array(documentSectionDBSchema),
  contributors: z.array(z.string().min(1)),
  tags: z.array(z.string().min(1)),
  searchTokens: z.array(z.string().min(1)),
  publicContext: publicContextSchema.nullish(),
  roomContext: roomContextSchema.nullish(),
  cdnResources: z.array(z.string().min(1)),
  trackedCdnResources: z.array(z.string().min(1))
});

export const getDocumentParamsSchema = z.looseObject({
  documentId: idOrKeySchema
});

export const getDocumentQuerySchema = z.strictObject({
  view: z.enum(DOC_VIEW_QUERY_PARAM).optional(),
  templateDocumentId: idOrKeySchema.optional()
});

export type DbDocument = z.infer<typeof documentDBSchema>;
export type DbDocumentRevision = z.infer<typeof documentRevisionDBSchema>;
export type DbDocumentSection = z.infer<typeof documentSectionDBSchema>;
export type PublicContext = z.infer<typeof publicContextSchema>;
export type RoomContext = z.infer<typeof roomContextSchema>;
