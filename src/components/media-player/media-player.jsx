import PropTypes from 'prop-types';
import classNames from 'classnames';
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
import MediaPlayerProgressBar from './media-player-progress-bar.jsx';
import { getSourceType, isInternalSourceType } from '../../utils/source-utils.js';
import MediaPlayerControls, { MEDIA_PLAYER_CONTROLS_STATE } from './media-player-controls.jsx';
import {
  MEDIA_SCREEN_MODE,
  MEDIA_ASPECT_RATIO,
  MEDIA_PROGRESS_INTERVAL_IN_MILLISECONDS,
  DEFAULT_MEDIA_PLAYBACK_RATE,
  SOURCE_TYPE
} from '../../domain/constants.js';
import { noop } from '../../utils/noop.ts';
import { contentWidthClassName } from '../utility-classes.ts';

const getCurrentPositionInfo = (parts, durationInMilliseconds, playedMilliseconds) => {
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

const DEFAULT_MEDIA_PLAYER_MEDIA_PLAYER_REF = {
  current: null
};
const DEFAULT_MEDIA_PLAYER_PARTS = [];
const DEFAULT_MEDIA_PLAYER_PLAYBACK_RANGE = [0, 1];

function MediaPlayer({
  allowDownload = false,
  allowFullscreen = false,
  allowLoop = false,
  allowPartClick = false,
  allowMediaInfo = false,
  allowPlaybackRate = false,
  aspectRatio = MEDIA_ASPECT_RATIO.sixteenToNine,
  clickToPlay = true,
  customScreenOverlay = null,
  customUnderControlsContent = null,
  customUnderScreenContent = null,
  downloadFileName = null,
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
}) {
  const playerRef = useRef();
  const mediaPlayerInstanceId = useId();
  const httpClient = useService(HttpClient);
  const clientConfig = useService(ClientConfig);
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

  const [mediaInfoDialogProps, setMediaInfoDialogProps] = useState({ sourceUrl: null, isOpen: false });

  const appliedVolume = volume ?? internalVolume;
  const appliedPlaybackRate = playbackRate ?? internalPlaybackRate;

  const handleDuration = newDurationInMilliseconds => {
    setDurationInMilliseconds(newDurationInMilliseconds);
    onDuration(newDurationInMilliseconds);
  };

  const handleProgress = progressInMilliseconds => {
    setPlayedMilliseconds(progressInMilliseconds);
    onProgress(progressInMilliseconds);
  };

  const handlePlayClick = () => {
    playerRef.current.play();
  };

  const handlePlaying = () => {
    onPlay();
    setIsPlaying(true);
  };

  const handlePauseClick = () => {
    playerRef.current.pause();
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
      playerRef.current.play();
    }
  };

  const handleSeek = milliseconds => {
    setLastReachedPartEndIndex(-1);
    playerRef.current.seekToTimecode(milliseconds);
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

  const handleFullscreenChange = newIsFullscreen => {
    if (newIsFullscreen) {
      playerRef.current?.fullscreen?.enter();
    } else {
      playerRef.current?.fullscreen?.exit();
    }
  };

  const triggerSeekToTimecode = timecodeInMilliseconds => {
    const newPlayedMilliseconds = Math.min(timecodeInMilliseconds, durationInMilliseconds);
    playerRef.current.seekToTimecode(newPlayedMilliseconds);
    setPlayedMilliseconds(newPlayedMilliseconds);
    onSeek();
  };

  const triggerSeekToPart = partIndex => {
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
    play: () => playerRef.current.play(),
    pause: () => playerRef.current.pause(),
    stop: () => playerRef.current.stop(),
    get fullscreen() {
      return playerRef.current?.fullscreen;
    },
    reset: triggerReset,
    seekToTimecode: triggerSeekToTimecode,
    seekToPart: triggerSeekToPart
  };

  const sourceType = getSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const Player = sourceType === SOURCE_TYPE.youtube ? YoutubePlayer : Html5Player;
  const noScreen = screenMode === MEDIA_SCREEN_MODE.none;
  const canShowMediaInfo = sourceType === SOURCE_TYPE.mediaLibrary;
  const canEnterFullscreen = isFullscreenSupported && allowFullscreen && screenMode !== MEDIA_SCREEN_MODE.none;

  const mainClasses = classNames(
    'MediaPlayer',
    { 'MediaPlayer--noScreen': noScreen },
    { 'MediaPlayer--hidden': noScreen && !!renderControls && !!renderProgressBar },
    { 'is-fullscreen': !!isFullscreen }
  );

  const playerClasses = classNames(
    'MediaPlayer-player',
    contentWidthClassName(screenWidth),
    { 'MediaPlayer-player--noScreen': noScreen },
    { 'MediaPlayer-player--hidden': noScreen && !!renderControls && !!renderProgressBar },
    { 'MediaPlayer-player--sixteenToNine': aspectRatio === MEDIA_ASPECT_RATIO.sixteenToNine },
    { 'MediaPlayer-player--fourToThree': aspectRatio === MEDIA_ASPECT_RATIO.fourToThree }
  );

  const underPlayerContentClasses = classNames('MediaPlayer-underPlayerContent', { 'is-fullscreen': !!isFullscreen });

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
            screenMode={screenMode}
            state={isPlaying ? MEDIA_PLAYER_CONTROLS_STATE.playing : MEDIA_PLAYER_CONTROLS_STATE.paused}
            volume={appliedVolume}
            loopMedia={loopMedia}
            isFullscreen={isFullscreen}
            playbackRate={internalPlaybackRate}
            onShowMediaInfoClick={handleShowMediaInfoClick}
            onDownloadClick={allowDownload ? handleDownloadClick : null}
            onPauseClick={handlePauseClick}
            onPlaybackRateChange={setInternaPlaybackRate}
            onLoopMediaChange={allowLoop ? setLoopMedia : null}
            onFullscreenChange={canEnterFullscreen ? handleFullscreenChange : null}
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

MediaPlayer.propTypes = {
  allowDownload: PropTypes.bool,
  allowFullscreen: PropTypes.bool,
  allowLoop: PropTypes.bool,
  allowPartClick: PropTypes.bool,
  allowMediaInfo: PropTypes.bool,
  allowPlaybackRate: PropTypes.bool,
  aspectRatio: PropTypes.oneOf(Object.values(MEDIA_ASPECT_RATIO)),
  clickToPlay: PropTypes.bool,
  customScreenOverlay: PropTypes.node,
  customUnderScreenContent: PropTypes.node,
  customUnderControlsContent: PropTypes.node,
  downloadFileName: PropTypes.string,
  initialVolume: PropTypes.number,
  millisecondsLength: PropTypes.number,
  mediaPlayerRef: PropTypes.shape({
    current: PropTypes.any
  }),
  parts: PropTypes.arrayOf(
    PropTypes.shape({
      startPosition: PropTypes.number.isRequired
    })
  ),
  playbackRange: PropTypes.arrayOf(PropTypes.number),
  playbackRate: PropTypes.number,
  posterImageUrl: PropTypes.string,
  preload: PropTypes.bool,
  renderControls: PropTypes.func,
  renderProgressBar: PropTypes.func,
  screenMode: PropTypes.oneOf(Object.values(MEDIA_SCREEN_MODE)),
  screenWidth: PropTypes.oneOf([...Array(101).keys()]),
  sourceUrl: PropTypes.string.isRequired,
  volume: PropTypes.number,
  onDuration: PropTypes.func,
  onEnded: PropTypes.func,
  onEnterFullscreen: PropTypes.func,
  onExitFullscreen: PropTypes.func,
  onPartEndReached: PropTypes.func,
  onPause: PropTypes.func,
  onPlay: PropTypes.func,
  onPlayingPartIndexChange: PropTypes.func,
  onProgress: PropTypes.func,
  onReady: PropTypes.func,
  onSeek: PropTypes.func,
  onSeekEnd: PropTypes.func,
  onSeekStart: PropTypes.func
};

export default remountOnPropChanges(MediaPlayer, ({ sourceUrl, playbackRange = [0, 1], aspectRatio }) => {
  return [sourceUrl, ...playbackRange, aspectRatio].join('|');
});
