import * as z from 'zod';
import uniqueId from '../../utils/unique-id.js';
import { MEDIA_ASPECT_RATIO, MULTITRACK_PLAYER_TYPE } from '../../domain/constants.js';
import { validate } from '../../domain/validation.ts';
import { DUPLICATE_KEYS_MESSAGE, hasUniqueKeys } from '../../domain/schemas/shared-schemas.ts';
import type { TFunction } from 'i18next';

const contentSchema = z.strictObject({
  tracks: z
    .array(
      z.strictObject({
        key: z.string().min(1),
        name: z.string(),
        sourceUrl: z.string(),
        copyrightNotice: z.string(),
        playbackRange: z.array(z.number().min(0).max(1))
      })
    )
    .min(1)
    .refine(hasUniqueKeys, DUPLICATE_KEYS_MESSAGE),
  volumePresets: z
    .array(
      z.strictObject({
        name: z.string().min(1),
        tracks: z.array(z.number().min(0).max(1)).min(1)
      })
    )
    .min(1),
  multitrackPlayerType: z.enum(MULTITRACK_PLAYER_TYPE),
  showVideo: z.boolean(),
  aspectRatio: z.enum(MEDIA_ASPECT_RATIO),
  posterImage: z.strictObject({
    sourceUrl: z.string()
  }),
  width: z.number().min(0).max(100),
  initialVolume: z.number().min(0).max(1)
});

export type MultitrackMediaContent = z.infer<typeof contentSchema>;

export function createDefaultTrack() {
  return {
    key: uniqueId.create(),
    name: '',
    sourceUrl: '',
    copyrightNotice: '',
    playbackRange: [0, 1]
  };
}

export function createDefaultVolumePreset(t: TFunction, tracksCount: number) {
  return {
    name: t('common:defaultVolumePreset'),
    tracks: Array.from({ length: tracksCount }, () => 1)
  };
}

export function createDefaultContent(t: TFunction): MultitrackMediaContent {
  const tracks = [createDefaultTrack()];
  return {
    tracks,
    volumePresets: [createDefaultVolumePreset(t, tracks.length)],
    multitrackPlayerType: MULTITRACK_PLAYER_TYPE.default,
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
