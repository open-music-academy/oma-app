import * as z from 'zod';
import { RESOURCE_TYPE } from '../constants.js';
import { emailValidationPattern, slugValidationPattern } from '../validation-constants.js';

// Strings must not be empty, unless an empty string makes sense for the property: hence the many z.string().min(1).
// Objects are strict: unknown keys are an error.

export const DUPLICATE_KEYS_MESSAGE = 'The keys of the items must be unique';

export function hasUniqueKeys(items: { key: string }[]) {
  return new Set(items.map(item => item.key)).size === items.length;
}

export const lowerCaseStringSchema = z
  .string()
  .min(1)
  .refine(value => value === value.toLocaleLowerCase(), 'Must be in lower case');

export const trimmedStringSchema = z
  .string()
  .refine(value => value === value.trim(), 'Must not begin or end with whitespace');

export const anyRequiredValueSchema = z.any().refine(value => typeof value !== 'undefined', 'Is required');

export const idOrKeySchema = z
  .string()
  .regex(/^[a-zA-Z0-9]+$/)
  .min(15)
  .max(30);

export const boolStringSchema = z.literal(['true', 'false', true, false]);

export const millisecondsStringSchema = z.string().regex(/^\d+$/);

export const slugSchema = z.union([z.literal(''), z.string().regex(slugValidationPattern)]);

export const emailSchema = z.string().regex(emailValidationPattern);

export const commonMediaItemProperties = {
  _id: idOrKeySchema,
  resourceType: z.enum(RESOURCE_TYPE),
  contentType: z.string().min(1),
  size: z.int().min(0),
  createdOn: z.date(),
  createdBy: idOrKeySchema,
  name: z.string().min(1),
  url: z.string().min(1)
};

export const paginationSchema = z.strictObject({
  page: z.string().min(1),
  pageSize: z.string().min(1)
});
