import * as z from 'zod';
import { EVENT_TYPE } from '../constants.js';
import { idOrKeySchema } from './shared-schemas.ts';

const documentRevisionCreatedParamsSchema = z.strictObject({
  userId: idOrKeySchema,
  documentId: idOrKeySchema,
  documentRevisionId: idOrKeySchema,
  roomId: idOrKeySchema.nullable()
});

const documentCommentCreatedParamsSchema = z.strictObject({
  userId: idOrKeySchema,
  documentId: idOrKeySchema,
  documentCommentId: idOrKeySchema,
  roomId: idOrKeySchema.nullable()
});

const roomMessageCreatedParamsSchema = z.strictObject({
  userId: idOrKeySchema,
  roomId: idOrKeySchema,
  roomMessageKey: idOrKeySchema
});

const documentInputCreatedParamsSchema = z.strictObject({
  userId: idOrKeySchema,
  documentInputId: idOrKeySchema,
  documentId: idOrKeySchema,
  roomId: idOrKeySchema
});

const documentInputCommentCreatedParamsSchema = z.strictObject({
  userId: idOrKeySchema,
  commentKey: idOrKeySchema,
  documentInputId: idOrKeySchema,
  documentId: idOrKeySchema,
  roomId: idOrKeySchema
});

const PARAMS_SCHEMAS_BY_EVENT_TYPE = {
  [EVENT_TYPE.documentRevisionCreated]: documentRevisionCreatedParamsSchema,
  [EVENT_TYPE.documentCommentCreated]: documentCommentCreatedParamsSchema,
  [EVENT_TYPE.roomMessageCreated]: roomMessageCreatedParamsSchema,
  [EVENT_TYPE.documentInputCreated]: documentInputCreatedParamsSchema,
  [EVENT_TYPE.documentInputCommentCreated]: documentInputCommentCreatedParamsSchema
};

// Creates the schema of an object that has an event type and, depending on it, the parameters of the event
export function createSchemaWithEventParams({ typeKey, paramsKey, otherProperties }) {
  const options = Object.entries(PARAMS_SCHEMAS_BY_EVENT_TYPE).map(([eventType, paramsSchema]) =>
    z.strictObject({ ...otherProperties, [typeKey]: z.literal(eventType), [paramsKey]: paramsSchema })
  );
  return z.discriminatedUnion(typeKey, options);
}

export const eventDbSchema = createSchemaWithEventParams({
  typeKey: 'type',
  paramsKey: 'params',
  otherProperties: {
    _id: idOrKeySchema,
    createdOn: z.date(),
    processedOn: z.date().nullable(),
    processingErrors: z.array(z.looseObject({}))
  }
});
