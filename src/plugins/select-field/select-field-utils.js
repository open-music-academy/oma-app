import * as z from 'zod';
import uniqueId from '../../utils/unique-id.js';
import { MAXIMUM_MAX_COLUMNS_VALUE, SELECT_FIELD_MODE } from './constants.js';
import { validate } from '../../domain/validation.ts';
import { DUPLICATE_KEYS_MESSAGE, hasUniqueKeys } from '../../domain/schemas/shared-schemas.ts';

export function createDefaultItem() {
  return {
    key: uniqueId.create(),
    text: ''
  };
}

export function createDefaultContent() {
  return {
    mode: SELECT_FIELD_MODE.singleSelection,
    label: '',
    maxColumns: 1,
    width: 100,
    items: [createDefaultItem()]
  };
}

export function validateContent(content) {
  const schema = z.strictObject({
    mode: z.enum(SELECT_FIELD_MODE),
    label: z.string(),
    maxColumns: z.int().min(1).max(MAXIMUM_MAX_COLUMNS_VALUE),
    width: z.int().min(0).max(100),
    items: z
      .array(
        z.strictObject({
          key: z.string().min(1),
          text: z.string()
        })
      )
      .refine(hasUniqueKeys, DUPLICATE_KEYS_MESSAGE)
  });

  validate(content, schema);
}
