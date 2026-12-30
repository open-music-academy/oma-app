import * as z from 'zod';
import { EVENT_TYPE, type EventType } from '../constants.ts';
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

export type EventParamsByType = {
  [Type in EventType]: z.infer<(typeof PARAMS_SCHEMAS_BY_EVENT_TYPE)[Type]>;
};

type EventWithParams<TypeKey extends string, ParamsKey extends string> = {
  [Type in EventType]: Record<TypeKey, Type> & Record<ParamsKey, EventParamsByType[Type]>;
}[EventType];

type SchemaWithEventParamsOptions<TypeKey, ParamsKey, Shape> = {
  typeKey: TypeKey;
  paramsKey: ParamsKey;
  otherProperties: Shape;
};

// Creates the schema of an object that has an event type and, depending on it, the parameters of the event
export function createSchemaWithEventParams<
  TypeKey extends string,
  ParamsKey extends string,
  Shape extends z.ZodRawShape
>({ typeKey, paramsKey, otherProperties }: SchemaWithEventParamsOptions<TypeKey, ParamsKey, Shape>) {
  const options = Object.entries(PARAMS_SCHEMAS_BY_EVENT_TYPE).map(([eventType, paramsSchema]) =>
    z.strictObject({ ...otherProperties, [typeKey]: z.literal(eventType), [paramsKey]: paramsSchema })
  );
  // The keys are only known as variables here, so TypeScript cannot infer the result
  return z.discriminatedUnion(typeKey, options as never) as unknown as z.ZodType<
    z.infer<z.ZodObject<Shape>> & EventWithParams<TypeKey, ParamsKey>
  >;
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

export type DbEvent = z.infer<typeof eventDbSchema>;
