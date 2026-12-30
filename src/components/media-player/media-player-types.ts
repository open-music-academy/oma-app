// Types that the media players share with their editors and the plugins

// What a player offers through its `mediaPlayerRef`
export type MediaPlayerApi = {
  play: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
  seekToTimecode: (milliseconds: number) => void;
  seekToPart: (partIndex: number) => void;
  readonly fullscreen?: { enter: () => void; exit: () => void };
};

export type MediaPlayerApiRef = { current: MediaPlayerApi | null };

// One track of a multitrack player; the range is a pair of fractions of the duration, from 0 to 1
export type MultitrackSource = {
  key: string;
  name: string;
  sourceUrl: string;
  playbackRange: number[];
};

// The volume of every track, from 0 to 1
export type VolumePreset = {
  name: string;
  tracks: number[];
};
