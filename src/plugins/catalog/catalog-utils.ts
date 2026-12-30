import * as z from 'zod';
import uniqueId from '../../utils/unique-id.js';
import { maxDocumentCommentTextLength } from '../../domain/validation-constants.js';
import { DISPLAY_MODE, DEFAULT_MAX_TILES_PER_ROW, TILES_HOVER_EFFECT, LINK_SOURCE_TYPE } from './constants.ts';
import { validate } from '../../domain/validation.ts';
import { DUPLICATE_KEYS_MESSAGE, hasUniqueKeys } from '../../domain/schemas/shared-schemas.ts';

const contentSchema = z.strictObject({
  displayMode: z.enum(DISPLAY_MODE),
  title: z.string(),
  width: z.number().min(0).max(100),
  items: z
    .array(
      z.strictObject({
        key: z.string().min(1),
        title: z.string(),
        image: z.strictObject({
          sourceUrl: z.string()
        }),
        link: z.strictObject({
          sourceType: z.enum(LINK_SOURCE_TYPE),
          sourceUrl: z.string(),
          documentId: z.string().min(1).nullable(),
          description: z.string().max(maxDocumentCommentTextLength)
        })
      })
    )
    .refine(hasUniqueKeys, DUPLICATE_KEYS_MESSAGE),
  imageTilesConfig: z.strictObject({
    maxTilesPerRow: z.number().min(1),
    hoverEffect: z.enum(TILES_HOVER_EFFECT)
  })
});

export type CatalogContent = z.infer<typeof contentSchema>;

export type CatalogItem = CatalogContent['items'][number];

function createDefaultItemImage() {
  return {
    sourceUrl: ''
  };
}

export function createDefaultItem(): CatalogItem {
  return {
    key: uniqueId.create(),
    title: '',
    image: createDefaultItemImage(),
    link: {
      sourceType: LINK_SOURCE_TYPE.documentId,
      sourceUrl: '',
      documentId: null,
      description: ''
    }
  };
}

function createDefaultImageTileConfig(): CatalogContent['imageTilesConfig'] {
  return {
    maxTilesPerRow: DEFAULT_MAX_TILES_PER_ROW,
    hoverEffect: TILES_HOVER_EFFECT.none
  };
}

export function createDefaultContent(): CatalogContent {
  return {
    displayMode: DISPLAY_MODE.linkList,
    title: '',
    width: 100,
    items: Array.from({ length: DEFAULT_MAX_TILES_PER_ROW }, createDefaultItem),
    imageTilesConfig: createDefaultImageTileConfig()
  };
}

export function validateContent(content: unknown) {
  validate(content, contentSchema);
}

export function consolidateForDisplayMode(content: CatalogContent): CatalogContent {
  if (content.displayMode !== DISPLAY_MODE.imageTiles) {
    return {
      ...content,
      items: content.items.map(item => ({ ...item, image: createDefaultItemImage() })),
      imageTilesConfig: createDefaultImageTileConfig()
    };
  }

  return content;
}
