import { Clock } from './clock.ts';
import type { PlayStateChangedHandler, StateChangedHandler } from './track.ts';
import { TrackGroup, type TrackGroupOptions } from './track-group.ts';
import { MediaDecoder } from './media-decoder.ts';
import { MediaDownloader } from './media-downloader.ts';
import { AudioContextProvider } from './audio-context-provider.ts';
import {
  DEFAULT_GAIN_PARAMS,
  type GainParams,
  IS_BROWSER,
  PLAY_STATE,
  type PlayerState,
  type PlayState,
  STATE
} from './constants.ts';

export type MultitrackAudioPlayerOptions = TrackGroupOptions & {
  autoInitialize?: boolean;
  autoLoad?: boolean;
  onPositionChanged?: (newPosition: number) => void;
};

export class MultitrackAudioPlayer {
  #clock: Clock;
  #trackGroup: TrackGroup;
  #onStateChanged: StateChangedHandler;
  #onPositionChanged: (newPosition: number) => void;
  #onPlayStateChanged: PlayStateChangedHandler;
  #lastReportedPosition: number;

  constructor({
    trackConfiguration,
    autoInitialize = false,
    autoLoad = false,
    loop = false,
    autoRewind = false,
    gainParams = DEFAULT_GAIN_PARAMS,
    mediaDecoder = new MediaDecoder(),
    mediaDownloader = new MediaDownloader(),
    audioContextProvider = new AudioContextProvider(),
    onStateChanged = () => {},
    onPlayStateChanged = () => {},
    onPositionChanged = () => {}
  }: MultitrackAudioPlayerOptions) {
    this.#clock = new Clock({ onTick: () => this.#handleClockTick() });
    this.#onStateChanged = onStateChanged;
    this.#onPlayStateChanged = onPlayStateChanged;
    this.#onPositionChanged = onPositionChanged;

    this.#trackGroup = new TrackGroup({
      trackConfiguration,
      loop,
      autoRewind,
      gainParams,
      mediaDecoder,
      mediaDownloader,
      audioContextProvider,
      onStateChanged: (newState, error) => {
        this.#handleTrackGroupStateChanged(newState, error);
        if (newState === STATE.initialized && autoLoad && IS_BROWSER) {
          this.load();
        }
      },
      onPlayStateChanged: newPlayState => {
        this.#handleTrackGroupPlayStateChanged(newPlayState);
      }
    });

    this.#lastReportedPosition = this.#trackGroup.position;

    if (autoInitialize && IS_BROWSER) {
      this.initialize();
    }
  }

  get error() {
    return this.#trackGroup.error;
  }

  get trackConfiguration() {
    return this.#trackGroup.trackConfiguration;
  }

  get tracks() {
    return this.#trackGroup.tracks;
  }

  get state() {
    return this.#trackGroup.state;
  }

  get playState() {
    return this.#trackGroup.playState;
  }

  get duration() {
    return this.#trackGroup.duration;
  }

  get position() {
    return this.#trackGroup.position;
  }

  set position(newPosition: number) {
    this.#trackGroup.position = newPosition;
    this.#reportPosition();
  }

  get loop() {
    return this.#trackGroup.loop;
  }

  set loop(newLoop: boolean) {
    this.#trackGroup.loop = newLoop;
  }

  get autoRewind() {
    return this.#trackGroup.autoRewind;
  }

  set autoRewind(newAutoRewind: boolean) {
    this.#trackGroup.autoRewind = newAutoRewind;
  }

  get gainParams() {
    return this.#trackGroup.gainParams;
  }

  set gainParams(newGainParams: GainParams) {
    this.#trackGroup.gainParams = newGainParams;
  }

  get soloTrackIndex() {
    return this.#trackGroup.soloTrackIndex;
  }

  set soloTrackIndex(newSoloTrackIndex: number | undefined) {
    this.#trackGroup.soloTrackIndex = newSoloTrackIndex;
  }

  #handleClockTick() {
    this.#reportPosition();
  }

  #handleTrackGroupStateChanged(newState: PlayerState, error: Error | null) {
    if (newState === STATE.faulted) {
      this.#clock.stop();
    }

    this.#onStateChanged(newState, error);
  }

  #handleTrackGroupPlayStateChanged(newPlayState: PlayState) {
    if (newPlayState === PLAY_STATE.started) {
      this.#clock.start(true);
    } else {
      this.#clock.stop(true);
    }

    this.#onPlayStateChanged(newPlayState);
  }

  #reportPosition() {
    const newPosition = this.#trackGroup.position;
    if (newPosition !== this.#lastReportedPosition) {
      this.#lastReportedPosition = newPosition;
      this.#onPositionChanged(newPosition);
    }
  }

  initialize() {
    return this.#trackGroup.initialize();
  }

  load() {
    return this.#trackGroup.load();
  }

  start(position: number | null = null) {
    this.#trackGroup.start(position);
    this.#clock.start(true);
  }

  pause() {
    this.#trackGroup.pause();
    this.#clock.stop(true);
  }

  stop(moveToEnd = false) {
    this.#trackGroup.stop(moveToEnd);
    this.#clock.stop(true);
  }

  dispose() {
    this.#clock.dispose();
    this.#trackGroup.dispose();
    this.#lastReportedPosition = 0;
  }
}
