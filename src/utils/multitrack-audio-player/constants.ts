import type { ValueOf } from '../../domain/constants.ts';

export const STATE = {
  created: 'created',
  initializing: 'initializing',
  initialized: 'initialized',
  loading: 'loading',
  ready: 'ready',
  faulted: 'faulted',
  disposed: 'disposed'
} as const;

export type PlayerState = ValueOf<typeof STATE>;

export const PLAY_STATE = {
  started: 'started',
  pausing: 'pausing',
  stopped: 'stopped'
} as const;

export type PlayState = ValueOf<typeof PLAY_STATE>;

/** The start and end of the played range, as fractions of the track's duration */
export type PlaybackRange = readonly number[];

export type GainParams = {
  gain: number;
  mute: boolean;
};

export const GAIN_DECAY_DURATION = 0.015;

export const DEFAULT_MAX_CONCURRENCY = 2;

export const DEFAULT_PLAYBACK_RANGE: PlaybackRange = [0, 1];

export const DEFAULT_GAIN_PARAMS: GainParams = { gain: 1, mute: false };

export const IS_BROWSER = typeof window === 'object' && typeof document === 'object' && document.nodeType === 9;
