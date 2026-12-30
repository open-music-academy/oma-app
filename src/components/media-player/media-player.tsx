import { cn } from 'cn';
import Html5Player from './html5-player.jsx';
import YoutubePlayer from './youtube-player.jsx';
import { useService } from '../container-context.js';
import MediaInfoDialog from './media-info-dialog.jsx';
import AudioIcon from '../icons/general/audio-icon.jsx';
import HttpClient from '../../api-clients/http-client.ts';
import ClientConfig from '../../bootstrap/client-config.js';
import { useIsFullscreenSupported } from '../../ui/hooks.js';
import { remountOnPropChanges } from '../../ui/react-helper.jsx';
import React, { useEffect, useId, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import MediaPlayerProgressBar from './media-player-progress-bar.tsx';
import { getSourceType, isInternalSourceType } from '../../utils/source-utils.ts';
import MediaPlayerControls, { MEDIA_PLAYER_CONTROLS_STATE } from './media-player-controls.tsx';
import {
  MEDIA_SCREEN_MODE,
  MEDIA_ASPECT_RATIO,
  MEDIA_PROGRESS_INTERVAL_IN_MILLISECONDS,
  DEFAULT_MEDIA_PLAYBACK_RATE,
  SOURCE_TYPE
} from '../../domain/constants.ts';
import { noop } from '../../utils/noop.ts';
import { contentWidthClassName } from '../utility-classes.ts';
import type { MediaPlayerApi, MediaPlayerApiRef } from './media-player-types.ts';

// Plays audio and video files and YouTube videos: the screen (or none), a progress bar and the controls, which the caller
// can replace, with room for custom content.

type MediaPart = { startPosition: number; text?: string };

type InnerPlayerApi = Omit<MediaPlayerApi, 'seekToPart'>;

type InnerPlayerProps = {
  aspectRatio: string;
  audioOnly: boolean;
  clickToPlay: boolean;
  fullscreenContainerId: string | null;
  playbackRange: number[];
  playbackRate: number;
  playerRef: { current: InnerPlayerApi | null };
  preload: boolean;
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

// The two wrappers around plyr are JavaScript
const FilePlayer = Html5Player as unknown as ComponentType<InnerPlayerProps>;
const VideoPlatformPlayer = YoutubePlayer as unknown as ComponentType<InnerPlayerProps>;

export type MediaPlayerProps = {
  allowDownload?: boolean;
  allowFullscreen?: boolean;
  allowLoop?: boolean;
  allowPartClick?: boolean;
  allowMediaInfo?: boolean;
  allowPlaybackRate?: boolean;
  aspectRatio?: string;
  // Draws the content under the screen as a box that is attached to the screen, for custom content that needs one
  boxedUnderPlayerContent?: boolean;
  className?: string;
  clickToPlay?: boolean;
  customScreenOverlay?: ReactNode;
  customUnderControlsContent?: ReactNode;
  customUnderScreenContent?: ReactNode;
  downloadFileName?: string | null;
  // For a player without a screen inside the content of another player: no box of its own
  embedded?: boolean;
  initialVolume?: number;
  mediaPlayerRef?: MediaPlayerApiRef;
  millisecondsLength?: number;
  parts?: MediaPart[];
  // A pair of fractions of the duration, from 0 to 1
  playbackRange?: number[];
  playbackRate?: number | null;
  posterImageUrl?: string | null;
  preload?: boolean;
  renderControls?: (() => ReactNode) | null;
  renderProgressBar?: (() => ReactNode) | null;
  screenMode?: string;
  // In percent
  screenWidth?: number;
  sourceUrl: string;
  // Classes for the progress bar and the controls (except in fullscreen)
  underPlayerContentClassName?: string;
  // Controls the volume from outside; `initialVolume` leaves it to the player
  volume?: number | null;
  onDuration?: (milliseconds: number) => void;
  onEnded?: () => void;
  onEnterFullscreen?: () => void;
  onExitFullscreen?: () => void;
  onPartEndReached?: (partIndex: number) => void;
  onPause?: () => void;
  onPlay?: () => void;
  onPlayingPartIndexChange?: (partIndex: number) => void;
  onProgress?: (milliseconds: number) => void;
  onReady?: () => void;
  onSeek?: () => void;
  onSeekEnd?: () => void;
  onSeekStart?: () => void;
};

const getCurrentPositionInfo = (parts: MediaPart[], durationInMilliseconds: number, playedMilliseconds: number) => {
  const info = { currentPartIndex: -1, isPartEndReached: false };

  let partIndex = 0;
  let shouldContinueSearching = !!durationInMilliseconds;
  while (partIndex < parts.length && shouldContinueSearching) {
    const isLastPart = partIndex === parts.length - 1;
    const startTimecode = parts[partIndex].startPosition * durationInMilliseconds;
    const endTimecode = (parts[partIndex + 1]?.startPosition || 1) * durationInMilliseconds;
    const millisecondsBeforeOrAfterEnd = Math.abs(endTimecode - playedMilliseconds);

    // The part end event for the last part will be triggered by `handleEndReached`, so we exclude it here:
    if (!isLastPart && millisecondsBeforeOrAfterEnd <= MEDIA_PROGRESS_INTERVAL_IN_MILLISECONDS) {
      info.currentPartIndex = partIndex;
      info.isPartEndReached = true;
      shouldContinueSearching = false;
    } else if (startTimecode < playedMilliseconds) {
      info.currentPartIndex = partIndex;
    } else {
      shouldContinueSearching = false;
    }

    partIndex += 1;
  }

  return info;
};

const DEFAULT_MEDIA_PLAYER_MEDIA_PLAYER_REF: MediaPlayerApiRef = {
  current: null
};
const DEFAULT_MEDIA_PLAYER_PARTS: MediaPart[] = [];
const DEFAULT_MEDIA_PLAYER_PLAYBACK_RANGE = [0, 1];

function MediaPlayer({
  allowDownload = false,
  allowFullscreen = false,
  allowLoop = false,
  allowPartClick = false,
  allowMediaInfo = false,
  allowPlaybackRate = false,
  aspectRatio = MEDIA_ASPECT_RATIO.sixteenToNine,
  boxedUnderPlayerContent = false,
  className,
  clickToPlay = true,
  customScreenOverlay = null,
  customUnderControlsContent = null,
  customUnderScreenContent = null,
  downloadFileName = null,
  embedded = false,
  initialVolume = 1,
  mediaPlayerRef = DEFAULT_MEDIA_PLAYER_MEDIA_PLAYER_REF,
  millisecondsLength = 0,
  parts = DEFAULT_MEDIA_PLAYER_PARTS,
  playbackRange = DEFAULT_MEDIA_PLAYER_PLAYBACK_RANGE,
  playbackRate = null,
  posterImageUrl = null,
  preload = false,
  renderControls = null,
  renderProgressBar = null,
  screenMode = MEDIA_SCREEN_MODE.video,
  screenWidth = 100,
  sourceUrl,
  underPlayerContentClassName,
  volume = null,
  onDuration = noop,
  onEnded = noop,
  onEnterFullscreen = noop,
  onExitFullscreen = noop,
  onPartEndReached = noop,
  onPause = noop,
  onPlay = noop,
  onPlayingPartIndexChange = noop,
  onProgress = noop,
  onReady = noop,
  onSeek = noop,
  onSeekEnd = noop,
  onSeekStart = noop
}: MediaPlayerProps) {
  const playerRef = useRef<InnerPlayerApi | null>(null);
  const mediaPlayerInstanceId = useId();
  const httpClient = useService(HttpClient);
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const isFullscreenSupported = useIsFullscreenSupported();

  const [isSeeking, setIsSeeking] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopMedia, setLoopMedia] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playedMilliseconds, setPlayedMilliseconds] = useState(0);
  const [internalVolume, setInternalVolume] = useState(initialVolume);
  const [durationInMilliseconds, setDurationInMilliseconds] = useState(0);
  const [internalPlaybackRate, setInternaPlaybackRate] = useState(DEFAULT_MEDIA_PLAYBACK_RATE);

  const [lastPlayedPartIndex, setLastPlayedPartIndex] = useState(-1);
  const [lastReachedPartEndIndex, setLastReachedPartEndIndex] = useState(-1);

  const [mediaInfoDialogProps, setMediaInfoDialogProps] = useState<{ sourceUrl: string | null; isOpen: boolean }>({
    sourceUrl: null,
    isOpen: false
  });

  const appliedVolume = volume ?? internalVolume;
  const appliedPlaybackRate = playbackRate ?? internalPlaybackRate;

  const handleDuration = (newDurationInMilliseconds: number) => {
    setDurationInMilliseconds(newDurationInMilliseconds);
    onDuration(newDurationInMilliseconds);
  };

  const handleProgress = (progressInMilliseconds: number) => {
    setPlayedMilliseconds(progressInMilliseconds);
    onProgress(progressInMilliseconds);
  };

  const handlePlayClick = () => {
    playerRef.current?.play();
  };

  const handlePlaying = () => {
    onPlay();
    setIsPlaying(true);
  };

  const handlePauseClick = () => {
    playerRef.current?.pause();
    setIsPlaying(false);
  };

  const handlePausing = () => {
    onPause();
    setIsPlaying(false);
  };

  const handleEnded = () => {
    if (!isSeeking) {
      onEnded();
      setLastReachedPartEndIndex(-1);
      onPartEndReached(parts.length - 1);
    }
    setIsPlaying(false);
    if (!isSeeking && loopMedia) {
      playerRef.current?.play();
    }
  };

  const handleSeek = (milliseconds: number) => {
    setLastReachedPartEndIndex(-1);
    playerRef.current?.seekToTimecode(milliseconds);
    onSeek();
  };

  const handleSeekStart = () => {
    setIsSeeking(true);
    onSeekStart();
  };

  const handleSeekEnd = () => {
    setIsSeeking(false);
    onSeekEnd();
  };

  const handleShowMediaInfoClick = () => {
    setMediaInfoDialogProps({ sourceUrl, isOpen: true });
  };

  const handleMediaInfoDialogClose = () => {
    setMediaInfoDialogProps(oldProps => ({ ...oldProps, isOpen: false }));
  };

  const handleDownloadClick = () => {
    const withCredentials = isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
    httpClient.download(sourceUrl, downloadFileName, withCredentials);
  };

  const handleEnterFullscreen = () => {
    setIsFullscreen(true);
    onEnterFullscreen();
  };

  const handleExitFullscreen = () => {
    setIsFullscreen(false);
    onExitFullscreen();
  };

  const handleFullscreenChange = (newIsFullscreen: boolean) => {
    if (newIsFullscreen) {
      playerRef.current?.fullscreen?.enter();
    } else {
      playerRef.current?.fullscreen?.exit();
    }
  };

  const triggerSeekToTimecode = (timecodeInMilliseconds: number) => {
    const newPlayedMilliseconds = Math.min(timecodeInMilliseconds, durationInMilliseconds);
    playerRef.current?.seekToTimecode(newPlayedMilliseconds);
    setPlayedMilliseconds(newPlayedMilliseconds);
    onSeek();
  };

  const triggerSeekToPart = (partIndex: number) => {
    setLastReachedPartEndIndex(partIndex - 1);
    const partStartTimecode = (parts[partIndex]?.startPosition || 0) * durationInMilliseconds;
    triggerSeekToTimecode(partStartTimecode);
  };

  const triggerReset = () => {
    setLastReachedPartEndIndex(-1);
    playerRef.current?.reset();
  };

  useEffect(() => {
    if (isSeeking) {
      return;
    }

    const { currentPartIndex, isPartEndReached } = getCurrentPositionInfo(
      parts,
      durationInMilliseconds,
      playedMilliseconds
    );

    if (currentPartIndex !== lastPlayedPartIndex) {
      onPlayingPartIndexChange(currentPartIndex);
      setLastPlayedPartIndex(currentPartIndex);
    }

    if (isPartEndReached && currentPartIndex !== lastReachedPartEndIndex) {
      setLastReachedPartEndIndex(currentPartIndex);
      onPartEndReached(currentPartIndex);
    }
  }, [
    isSeeking,
    parts,
    durationInMilliseconds,
    playedMilliseconds,
    lastPlayedPartIndex,
    lastReachedPartEndIndex,
    onPlayingPartIndexChange,
    onPartEndReached
  ]);

  // The inner player sets playerRef while it renders, after this component. Its methods are looked up when they
  // are called: with React 19, a parent's timeout can call play() before this component renders again.
  mediaPlayerRef.current = {
    play: () => playerRef.current?.play(),
    pause: () => playerRef.current?.pause(),
    stop: () => playerRef.current?.stop(),
    get fullscreen() {
      return playerRef.current?.fullscreen;
    },
    reset: triggerReset,
    seekToTimecode: triggerSeekToTimecode,
    seekToPart: triggerSeekToPart
  };

  const sourceType = getSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const Player = sourceType === SOURCE_TYPE.youtube ? VideoPlatformPlayer : FilePlayer;
  const noScreen = screenMode === MEDIA_SCREEN_MODE.none;
  const canShowMediaInfo = sourceType === SOURCE_TYPE.mediaLibrary;
  const canEnterFullscreen = isFullscreenSupported && allowFullscreen && screenMode !== MEDIA_SCREEN_MODE.none;

  const isHidden = noScreen && !!renderControls && !!renderProgressBar;

  const mainClasses = cn(
    'relative',
    noScreen && 'bg-background-light',
    noScreen && (embedded ? 'rounded-b-md' : 'rounded-md'),
    noScreen && !embedded && !isHidden && 'p-[15px]',
    isHidden && 'h-0',
    className,
    isFullscreen && 'grid grid-flow-row items-center bg-black'
  );

  const playerClasses = cn(
    'relative mx-auto my-0 cursor-pointer [--plyr-video-background:transparent]',
    contentWidthClassName(screenWidth),
    noScreen && 'h-0',
    aspectRatio === MEDIA_ASPECT_RATIO.sixteenToNine && 'aspect-[16/9]',
    aspectRatio === MEDIA_ASPECT_RATIO.fourToThree && 'aspect-[4/3]'
  );

  const underPlayerContentClasses = cn(
    // In fullscreen it covers the bottom of the screen and appears while the mouse is over it
    isFullscreen
      && 'absolute bottom-0 h-5 w-full bg-white px-[15px] py-[5px] opacity-0 hovered:h-auto hovered:opacity-100 hovered:[transition:all_300ms_ease]',
    boxedUnderPlayerContent && 'bg-background-light p-[15px]',
    boxedUnderPlayerContent && !isFullscreen && 'rounded-b-md',
    !isFullscreen && underPlayerContentClassName
  );

  return (
    <div className={mainClasses} id={mediaPlayerInstanceId} key={`${mediaPlayerInstanceId}_${screenMode}`}>
      <div className={playerClasses}>
        <Player
          aspectRatio={aspectRatio}
          audioOnly={noScreen}
          clickToPlay={clickToPlay}
          fullscreenContainerId={canEnterFullscreen ? mediaPlayerInstanceId : null}
          playbackRange={playbackRange}
          playbackRate={appliedPlaybackRate}
          playerRef={playerRef}
          preload={preload}
          posterImageUrl={posterImageUrl}
          sourceUrl={sourceUrl}
          volume={appliedVolume}
          onDuration={handleDuration}
          onEnded={handleEnded}
          onEnterFullscreen={handleEnterFullscreen}
          onExitFullscreen={handleExitFullscreen}
          onPause={handlePausing}
          onPlay={handlePlaying}
          onProgress={handleProgress}
          onReady={onReady}
        />
        {screenMode === MEDIA_SCREEN_MODE.audio && (
          <div className="absolute inset-0 flex cursor-default items-center justify-center bg-white text-[100px] text-foreground-secondary phone:text-[50px]">
            <AudioIcon />
          </div>
        )}
        {!!customScreenOverlay && (
          <div className="absolute inset-0 flex cursor-default items-center justify-center">{customScreenOverlay}</div>
        )}
      </div>

      <div className={underPlayerContentClasses}>
        {customUnderScreenContent}
        {!!renderProgressBar && renderProgressBar()}
        {!renderProgressBar && (
          <MediaPlayerProgressBar
            allowPartClick={allowPartClick}
            durationInMilliseconds={durationInMilliseconds}
            millisecondsLength={millisecondsLength}
            parts={parts}
            playedMilliseconds={playedMilliseconds}
            onSeek={handleSeek}
            onSeekEnd={handleSeekEnd}
            onSeekStart={handleSeekStart}
          />
        )}

        {!!renderControls && renderControls()}
        {!renderControls && (
          <MediaPlayerControls
            allowDownload={allowDownload}
            allowLoop={allowLoop}
            allowMediaInfo={!!allowMediaInfo && canShowMediaInfo}
            allowFullscreen={canEnterFullscreen}
            allowPlaybackRate={allowPlaybackRate}
            durationInMilliseconds={durationInMilliseconds}
            millisecondsLength={millisecondsLength}
            playedMilliseconds={playedMilliseconds}
            state={isPlaying ? MEDIA_PLAYER_CONTROLS_STATE.playing : MEDIA_PLAYER_CONTROLS_STATE.paused}
            volume={appliedVolume}
            loopMedia={loopMedia}
            isFullscreen={isFullscreen}
            playbackRate={internalPlaybackRate}
            onShowMediaInfoClick={handleShowMediaInfoClick}
            onDownloadClick={allowDownload ? handleDownloadClick : undefined}
            onPauseClick={handlePauseClick}
            onPlaybackRateChange={setInternaPlaybackRate}
            onLoopMediaChange={allowLoop ? setLoopMedia : undefined}
            onFullscreenChange={canEnterFullscreen ? handleFullscreenChange : undefined}
            onPlayClick={handlePlayClick}
            onVolumeChange={setInternalVolume}
          />
        )}
        {customUnderControlsContent}
      </div>
      <MediaInfoDialog {...mediaInfoDialogProps} onClose={handleMediaInfoDialogClose} />
    </div>
  );
}

export default remountOnPropChanges(MediaPlayer, ({ sourceUrl, playbackRange = [0, 1], aspectRatio }) => {
  return [sourceUrl, ...playbackRange, aspectRatio].join('|');
});
