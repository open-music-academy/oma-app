import * as z from 'zod';
import uniqueId from '../../utils/unique-id.js';
import { MEDIA_ASPECT_RATIO, MULTITRACK_PLAYER_TYPE } from '../../domain/constants.js';
import { validate } from '../../domain/validation.ts';
import { DUPLICATE_KEYS_MESSAGE, hasUniqueKeys } from '../../domain/schemas/shared-schemas.ts';
import type { TFunction } from 'i18next';

const contentSchema = z.strictObject({
  player1: z.strictObject({
    track: z.strictObject({
      sourceUrl: z.string(),
      copyrightNotice: z.string(),
      playbackRange: z.array(z.number().min(0).max(1))
    }),
    showVideo: z.boolean(),
    aspectRatio: z.enum(MEDIA_ASPECT_RATIO),
    posterImage: z.strictObject({
      sourceUrl: z.string()
    }),
    initialVolume: z.number().min(0).max(1)
  }),
  player2: z.strictObject({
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
    initialVolume: z.number().min(0).max(1),
    multitrackPlayerType: z.enum(MULTITRACK_PLAYER_TYPE)
  }),
  note: z.string(),
  width: z.number().min(0).max(100)
});

export type CombinedMultitrackMediaContent = z.infer<typeof contentSchema>;

export function createDefaultPlayer1Track() {
  return {
    sourceUrl: '',
    copyrightNotice: '',
    playbackRange: [0, 1]
  };
}

export function createDefaultPlayer2Track() {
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

export function createDefaultContent(t: TFunction): CombinedMultitrackMediaContent {
  const player1Track = createDefaultPlayer1Track();
  const player2Tracks = [createDefaultPlayer2Track()];

  return {
    player1: {
      track: player1Track,
      showVideo: false,
      aspectRatio: MEDIA_ASPECT_RATIO.sixteenToNine,
      posterImage: { sourceUrl: '' },
      initialVolume: 1
    },
    player2: {
      tracks: player2Tracks,
      volumePresets: [createDefaultVolumePreset(t, player2Tracks.length)],
      initialVolume: 1,
      multitrackPlayerType: MULTITRACK_PLAYER_TYPE.default
    },
    note: '',
    width: 100
  };
}

export function validateContent(content: unknown) {
  validate(content, contentSchema);
}
