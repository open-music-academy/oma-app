import * as z from 'zod';
import { describe, expect, it } from 'vitest';
import { EVENT_TYPE } from '../constants.js';
import { createSchemaWithEventParams } from './event-schemas.js';
import { createDocumentDataBodySchema } from './document-schemas.js';
import { mediaLibraryItemMetadataBodySchema } from './media-library-item-schemas.js';

// Properties whose valid values depend on another property

const ID = 'abcdefghijklmnop';

describe('contexts of a document', () => {
  const publicContext = { allowedEditors: [], protected: false, archived: false, verified: false, review: null };
  const roomContext = { draft: false, inputSubmittingDisabled: false };

  it.each([
    { roomId: null, publicContext, isValid: true },
    { roomId: null, publicContext, roomContext: null, isValid: true },
    { roomId: ID, roomContext, isValid: true },
    { roomId: ID, roomContext, publicContext: null, isValid: true },
    { roomId: null, isValid: false },
    { roomId: null, roomContext, isValid: false },
    { roomId: null, publicContext, roomContext, isValid: false },
    { roomId: ID, isValid: false },
    { roomId: ID, publicContext, isValid: false },
    { roomId: ID, publicContext, roomContext, isValid: false }
  ])('$roomId, public: $publicContext, room: $roomContext → valid: $isValid', ({ isValid, ...values }) => {
    const data = { title: 'a', shortDescription: '', slug: '', language: 'de', tags: [], ...values };
    expect(createDocumentDataBodySchema.safeParse(data).success).toBe(isValid);
  });
});

describe('licenses of a media library item', () => {
  it.each([
    { allRightsReserved: true, licenses: [], isValid: true },
    { allRightsReserved: false, licenses: ['CC0-1.0'], isValid: true },
    { allRightsReserved: true, licenses: ['CC0-1.0'], isValid: false },
    { allRightsReserved: false, licenses: [], isValid: false },
    { allRightsReserved: false, licenses: ['unknown'], isValid: false }
  ])('all rights reserved: $allRightsReserved, $licenses → valid: $isValid', ({ isValid, ...values }) => {
    const data = { shortDescription: '', languages: ['de'], tags: ['a'], ...values };
    expect(mediaLibraryItemMetadataBodySchema.safeParse(data).success).toBe(isValid);
  });
});

describe('parameters of an event', () => {
  const schema = createSchemaWithEventParams({ typeKey: 'type', paramsKey: 'params', otherProperties: { n: z.int() } });
  const params = { userId: ID, roomId: ID, roomMessageKey: ID };

  it.each([
    { n: 1, type: EVENT_TYPE.roomMessageCreated, params, isValid: true },
    { n: 1, type: EVENT_TYPE.documentInputCreated, params, isValid: false },
    { n: 1, type: 'unknown', params, isValid: false },
    { n: 1, params, isValid: false },
    { n: 'a', type: EVENT_TYPE.roomMessageCreated, params, isValid: false }
  ])('$type, n: $n → valid: $isValid', ({ isValid, ...data }) => {
    expect(schema.safeParse(data).success).toBe(isValid);
  });
});
