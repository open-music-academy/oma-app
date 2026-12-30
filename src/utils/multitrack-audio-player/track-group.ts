import {
  type PlayerServices,
  type PlayStateChangedHandler,
  type StateChangedHandler,
  Track,
  type TrackOptions
} from './track.ts';
import { MediaDecoder } from './media-decoder.ts';
import { MediaDownloader } from './media-downloader.ts';
import { AudioContextProvider } from './audio-context-provider.ts';
import {
  DEFAULT_GAIN_PARAMS,
  type GainParams,
  PLAY_STATE,
  type PlayerState,
  type PlayState,
  STATE
} from './constants.ts';

export type TrackConfiguration = {
  tracks: TrackOptions[];
  /** -1: no track plays solo */
  soloTrackIndex?: number;
};

export type TrackGroupOptions = PlayerServices & {
  trackConfiguration: TrackConfiguration;
  loop?: boolean;
  autoRewind?: boolean;
  gainParams?: GainParams;
  onStateChanged?: StateChangedHandler;
  onPlayStateChanged?: PlayStateChangedHandler;
};

export class TrackGroup {
  // Mandatory fields:
  #trackConfiguration: TrackConfiguration | null;

  // Optional fields:
  #loop: boolean;
  #autoRewind: boolean;
  #gainParams: GainParams;
  #soloTrackIndex: number | undefined;
  #onStateChanged: StateChangedHandler | null;
  #onPlayStateChanged: PlayStateChangedHandler | null;

  // Internally assigned fields:
  #tracks: Track[];
  #state: PlayerState;
  #playState: PlayState;
  #masterTrack: Track | null;
  #error: Error | null;

  constructor({
    trackConfiguration,
    loop = false,
    autoRewind = false,
    gainParams = DEFAULT_GAIN_PARAMS,
    mediaDecoder = new MediaDecoder(),
    mediaDownloader = new MediaDownloader(),
    audioContextProvider = new AudioContextProvider(),
    onStateChanged = () => {},
    onPlayStateChanged = () => {}
  }: TrackGroupOptions) {
    this.#trackConfiguration = trackConfiguration;
    this.#loop = loop;
    this.#autoRewind = autoRewind;
    this.#gainParams = gainParams;
    this.#soloTrackIndex = trackConfiguration.soloTrackIndex;
    this.#state = STATE.created;
    this.#playState = PLAY_STATE.stopped;
    this.#error = null;
    this.#onStateChanged = onStateChanged;
    this.#onPlayStateChanged = onPlayStateChanged;

    this.#tracks = trackConfiguration.tracks.map(
      config =>
        new Track({
          ...config,
          mediaDecoder,
          mediaDownloader,
          audioContextProvider,
          onStateChanged: () => this.#handleTrackStateChanged(),
          onPlayStateChanged: () => this.#handleTrackPlayStateChanged()
        })
    );

    this.#masterTrack = this.#tracks[0] ?? null;

    // This will ensure all tracks have the correct initial gainParams,
    // as we do not set the value when calling the track constructor above:
    this.#applyGainParams();
  }

  get error() {
    return this.#error;
  }

  get trackConfiguration() {
    return this.#trackConfiguration;
  }

  get tracks() {
    return this.#tracks;
  }

  get state() {
    return this.#state;
  }

  get playState() {
    return this.#playState;
  }

  get duration() {
    return this.#state === STATE.ready ? this.#masterTrack?.duration : null;
  }

  get position() {
    return this.#masterTrack?.position ?? 0;
  }

  set position(newPosition: number) {
    for (const track of this.#tracks) {
      track.position = newPosition;
    }
  }

  get loop() {
    return this.#loop;
  }

  set loop(newLoop: boolean) {
    this.#loop = newLoop;
  }

  get autoRewind() {
    return this.#autoRewind;
  }

  set autoRewind(newAutoRewind: boolean) {
    this.#autoRewind = newAutoRewind;
  }

  get gainParams() {
    return this.#gainParams;
  }

  set gainParams(newGainParams: GainParams) {
    this.#gainParams = newGainParams;
    this.#applyGainParams();
  }

  get soloTrackIndex() {
    return this.#soloTrackIndex;
  }

  set soloTrackIndex(newSoloTrackIndex: number | undefined) {
    this.#soloTrackIndex = newSoloTrackIndex;
    this.#applyGainParams();
  }

  #applyGainParams() {
    const masterGain = this.#gainParams.mute ? 0 : this.#gainParams.gain;
    for (let i = 0; i < this.#tracks.length; i += 1) {
      this.#tracks[i].masterGain = this.#soloTrackIndex !== -1 && i !== this.#soloTrackIndex ? 0 : masterGain;
    }
  }

  #handleTrackStateChanged() {
    const allStates = new Set(this.#tracks.map(track => track.state));
    const firstError = this.#tracks.find(track => track.error)?.error ?? null;

    if (allStates.has(STATE.disposed)) {
      this.dispose();
    } else if (allStates.has(STATE.faulted)) {
      this.#tryChangeState(STATE.faulted, firstError);
    } else if (allStates.has(STATE.initializing)) {
      this.#tryChangeState(STATE.initializing);
    } else if (allStates.has(STATE.initialized)) {
      this.#tryChangeState(STATE.initialized);
    } else if (allStates.has(STATE.loading)) {
      this.#tryChangeState(STATE.loading);
    } else if (allStates.has(STATE.created)) {
      this.#tryChangeState(STATE.created);
    } else {
      this.#tryChangeState(STATE.ready);
    }
  }

  #handleTrackPlayStateChanged() {
    const masterTrackEnded =
      this.#playState === PLAY_STATE.started
      && this.#masterTrack!.playState === PLAY_STATE.stopped
      && this.#masterTrack!.position === this.#masterTrack?.duration;

    if (masterTrackEnded) {
      if (this.#loop) {
        this.start(0);
      } else {
        this.stop(true);
      }
    }

    this.#tryChangePlayState(this.#masterTrack!.playState);
  }

  #tryChangeState(newState: PlayerState, error: Error | null = null) {
    if (this.#state !== newState || this.#error !== error) {
      this.#state = newState;
      this.#error = error;
      this.#onStateChanged!(newState, error);
    }
  }

  #tryChangePlayState(newPlayState: PlayState) {
    if (this.#playState !== newPlayState) {
      this.#playState = newPlayState;
      this.#onPlayStateChanged!(newPlayState);
    }
  }

  initialize() {
    return Promise.all(this.#tracks.map(track => track.initialize()));
  }

  load() {
    return Promise.all(this.#tracks.map(track => track.load()));
  }

  start(position: number | null = null) {
    const playFromBeginning =
      this.#playState === PLAY_STATE.stopped && this.#autoRewind && (position ?? this.position) >= this.duration!;

    for (const track of this.#tracks) {
      track.start(playFromBeginning ? 0 : position);
    }
  }

  pause() {
    for (const track of this.#tracks) {
      track.pause();
    }
  }

  stop(moveToEnd = false) {
    for (const track of this.#tracks) {
      track.stop(moveToEnd);
    }
  }

  dispose() {
    if (this.#state === STATE.disposed) {
      return;
    }

    for (const track of this.#tracks) {
      track.dispose();
    }

    this.#trackConfiguration = null;
    this.#soloTrackIndex = -1;
    this.#state = STATE.disposed;
    this.#playState = PLAY_STATE.stopped;
    this.#error = null;
    this.#onStateChanged = null;
    this.#onPlayStateChanged = null;
    this.#masterTrack = null;
  }
}
