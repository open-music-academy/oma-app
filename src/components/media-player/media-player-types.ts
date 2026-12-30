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

export type InnerPlayerApi = Omit<MediaPlayerApi, 'seekToPart'>;

/** The props of the two wrappers around plyr */
export type InnerPlayerProps = {
  aspectRatio: string;
  audioOnly: boolean;
  clickToPlay: boolean;
  fullscreenContainerId: string | null;
  playbackRange: number[];
  playbackRate: number;
  playerRef: { current: InnerPlayerApi | null };
  preload?: boolean;
  posterImageUrl: string | null;
  sourceUrl: string;
  volume: number;
  onDuration: (milliseconds: number) => void;
  onEnded: () => void;
  onEnterFullscreen: () => void;
  onExitFullscreen: () => void;
  onPause: () => void;
  onPlay: () => void;
  onProgress: (milliseconds: number) => void;
  onReady: () => void;
};
