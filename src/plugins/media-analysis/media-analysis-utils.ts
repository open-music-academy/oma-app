import * as z from 'zod';
import uniqueId from '../../utils/unique-id.js';
import { MEDIA_ASPECT_RATIO } from '../../domain/constants.ts';
import { hexCodeValidationPattern } from '../../domain/validation-constants.ts';
import { validate } from '../../domain/validation.ts';
import { DUPLICATE_KEYS_MESSAGE, hasUniqueKeys } from '../../domain/schemas/shared-schemas.ts';

export const chapterSchema = z.strictObject({
  key: z.string().min(1),
  startPosition: z.number().min(0).max(1),
  color: z.string().regex(hexCodeValidationPattern, { error: issue => `Invalid color "${issue.input}"` }),
  title: z.string(),
  text: z.string()
});

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  copyrightNotice: z.string(),
  playbackRange: z.array(z.number().min(0).max(1)),
  chapters: z.array(chapterSchema).refine(hasUniqueKeys, DUPLICATE_KEYS_MESSAGE),
  showVideo: z.boolean(),
  aspectRatio: z.enum(MEDIA_ASPECT_RATIO),
  posterImage: z.strictObject({
    sourceUrl: z.string()
  }),
  width: z.number().min(0).max(100),
  initialVolume: z.number().min(0).max(1)
});

export type MediaAnalysisContent = z.infer<typeof contentSchema>;

export type Chapter = z.infer<typeof chapterSchema>;

export function createDefaultChapter() {
  return {
    key: uniqueId.create(),
    startPosition: 0,
    color: '#6D8BB1',
    title: '',
    text: ''
  };
}

export function createDefaultContent(): MediaAnalysisContent {
  return {
    sourceUrl: '',
    copyrightNotice: '',
    playbackRange: [0, 1],
    chapters: [createDefaultChapter()],
    showVideo: false,
    aspectRatio: MEDIA_ASPECT_RATIO.sixteenToNine,
    posterImage: { sourceUrl: '' },
    width: 100,
    initialVolume: 1
  };
}

export function validateContent(content: unknown) {
  validate(content, contentSchema);
}
