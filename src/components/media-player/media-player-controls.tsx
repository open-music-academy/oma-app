import { Dropdown } from '../dropdown.tsx';
import { Button } from '../ui/button.tsx';
import { useIsIOS } from '../../ui/hooks.ts';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useId } from 'react';
import { useNumberFormat } from '../locale-context.tsx';
import MediaVolumeSlider from './media-volume-slider.tsx';
import PlayIcon from '../icons/media-player/play-icon.tsx';
import PauseIcon from '../icons/media-player/pause-icon.tsx';
import { formatMillisecondsAsDuration } from '../../utils/media-utils.ts';
import { DEFAULT_MEDIA_PLAYBACK_RATE, MEDIA_PLAYBACK_RATES } from '../../domain/constants.ts';
import {
  IconDownload,
  IconMaximize,
  IconMinimize,
  IconInfoCircle,
  IconBrandSpeedtest,
  IconRepeat,
  IconRepeatOff,
  IconLoader2,
  IconCheck
} from '../icons/icons.tsx';
import { noop } from '../../utils/noop.ts';

export const MEDIA_PLAYER_CONTROLS_STATE = {
  paused: 'paused',
  playing: 'playing',
  loading: 'loading',
  waiting: 'waiting',
  disabled: 'disabled'
} as const;

type MediaPlayerControlsState = (typeof MEDIA_PLAYER_CONTROLS_STATE)[keyof typeof MEDIA_PLAYER_CONTROLS_STATE];

// The buttons, the volume and the time under a media player. The names of the controls are English and untranslated,
// as those of the other controls without text (D-078).

type MediaPlayerControlsProps = {
  allowDownload?: boolean;
  allowFullscreen?: boolean;
  allowLoop?: boolean;
  allowPlaybackRate?: boolean;
  allowMediaInfo?: boolean;
  durationInMilliseconds?: number;
  isFullscreen?: boolean;
  millisecondsLength?: number;
  playedMilliseconds?: number;
  state?: MediaPlayerControlsState;
  volume?: number;
  loopMedia?: boolean;
  playbackRate?: number;
  onShowMediaInfoClick?: () => void;
  onDownloadClick?: () => void;
  onFullscreenChange?: (isFullscreen: boolean) => void;
  onPauseClick?: () => void;
  onPlayClick?: () => void;
  onPlaybackRateChange?: (playbackRate: number) => void;
  onLoopMediaChange?: (loopMedia: boolean) => void;
  onVolumeChange?: (volume: number) => void;
};

function MediaPlayerControls({
  allowDownload = false,
  allowFullscreen = false,
  allowLoop = false,
  allowPlaybackRate = false,
  allowMediaInfo = false,
  durationInMilliseconds = 0,
  millisecondsLength = 0,
  playedMilliseconds = 0,
  state = MEDIA_PLAYER_CONTROLS_STATE.paused,
  volume = 1,
  loopMedia = false,
  isFullscreen = false,
  playbackRate = DEFAULT_MEDIA_PLAYBACK_RATE,
  onShowMediaInfoClick = noop,
  onDownloadClick = noop,
  onPauseClick = noop,
  onPlaybackRateChange = noop,
  onLoopMediaChange = noop,
  onFullscreenChange = noop,
  onPlayClick = noop,
  onVolumeChange = noop
}: MediaPlayerControlsProps) {
  const isIOS = useIsIOS();
  const componentInstanceId = useId();
  const formatNumber: (value: number) => string = useNumberFormat();
  const { t } = useTranslation('mediaPlayerControls');

  const handlePlaybackRateMenuItemClick = (key: string) => {
    onPlaybackRateChange(Number(key));
  };

  const handleLoopToggleButtonClick = () => {
    onLoopMediaChange(!loopMedia);
  };

  const handleFullscreenButtonClick = () => {
    onFullscreenChange(!isFullscreen);
  };

  const getPlaybackRateMenuItems = () => {
    return MEDIA_PLAYBACK_RATES.map(rate => ({
      key: rate.toString(),
      label: (
        <div className="grid auto-cols-max grid-flow-col items-center gap-control">
          <div className="w-3 text-(length:--oma-font-size-sm) leading-[12px]">
            {rate === playbackRate && <IconCheck />}
          </div>
          {rate === DEFAULT_MEDIA_PLAYBACK_RATE ? t('normal') : formatNumber(rate)}
        </div>
      )
    }));
  };

  const formattedPlayedTime = formatMillisecondsAsDuration(playedMilliseconds, { millisecondsLength });
  const formattedDuration = formatMillisecondsAsDuration(durationInMilliseconds, { millisecondsLength });

  const renderTimeDisplay = () => {
    return durationInMilliseconds ? (
      <Fragment>
        {formattedPlayedTime}&nbsp;/&nbsp;{formattedDuration}
      </Fragment>
    ) : (
      <Fragment>--:--&nbsp;/&nbsp;--:--</Fragment>
    );
  };

  const renderMediaPlaybackRate = () => {
    return <span className="text-(length:--oma-font-size-sm)">x {formatNumber(playbackRate)}</span>;
  };

  let primaryButton;
  let disableSecondaryControls;
  switch (state) {
    case MEDIA_PLAYER_CONTROLS_STATE.paused:
      primaryButton = (
        <Button variant="link" size="icon-lg" aria-label="Play" onClick={onPlayClick}>
          <PlayIcon />
        </Button>
      );
      disableSecondaryControls = false;
      break;
    case MEDIA_PLAYER_CONTROLS_STATE.playing:
      primaryButton = (
        <Button variant="link" size="icon-lg" aria-label="Pause" onClick={onPauseClick}>
          <PauseIcon />
        </Button>
      );
      disableSecondaryControls = false;
      break;
    case MEDIA_PLAYER_CONTROLS_STATE.loading:
      primaryButton = (
        <Button variant="link" size="icon-lg" aria-label="Loading">
          <IconLoader2 className="animate-[spin_2s_infinite_linear]" />
        </Button>
      );
      disableSecondaryControls = true;
      break;
    case MEDIA_PLAYER_CONTROLS_STATE.waiting:
      primaryButton = (
        <Button variant="link" size="icon-lg" aria-label="Play" onClick={onPlayClick}>
          <PlayIcon />
        </Button>
      );
      disableSecondaryControls = true;
      break;
    case MEDIA_PLAYER_CONTROLS_STATE.disabled:
      primaryButton = (
        <Button variant="link" size="icon-lg" aria-label="Play" disabled>
          <PlayIcon />
        </Button>
      );
      disableSecondaryControls = true;
      break;
    default:
      throw new Error(`Invalid media player control state '${state}'`);
  }

  return (
    <div
      id={componentInstanceId}
      role="group"
      aria-label="Player controls"
      className="flex items-start justify-between"
    >
      <div className="flex flex-wrap items-center justify-start">
        {primaryButton}
        {!isIOS && (
          <div className="mr-[15px] phone-portrait:hidden">
            <MediaVolumeSlider value={volume} disabled={disableSecondaryControls} onChange={onVolumeChange} />
          </div>
        )}
        <div role="timer" aria-label="Playback time" className="px-[6px] py-0">
          {renderTimeDisplay()}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-start">
        <div>
          {!!allowPlaybackRate && (
            <Dropdown
              placement="top"
              getContainer={() => document.getElementById(componentInstanceId) as HTMLElement}
              disabled={disableSecondaryControls}
              items={getPlaybackRateMenuItems()}
              onSelect={handlePlaybackRateMenuItemClick}
            >
              <Button
                variant="link"
                aria-label={
                  playbackRate === DEFAULT_MEDIA_PLAYBACK_RATE
                    ? 'Playback rate'
                    : `Playback rate x ${formatNumber(playbackRate)}`
                }
                disabled={disableSecondaryControls}
              >
                {playbackRate === DEFAULT_MEDIA_PLAYBACK_RATE ? <IconBrandSpeedtest /> : null}
                {playbackRate === DEFAULT_MEDIA_PLAYBACK_RATE ? null : renderMediaPlaybackRate()}
              </Button>
            </Dropdown>
          )}
          {!!allowLoop && (
            <Button
              variant="link"
              aria-label="Loop"
              aria-pressed={loopMedia}
              disabled={disableSecondaryControls}
              onClick={handleLoopToggleButtonClick}
              size="icon"
            >
              {loopMedia ? <IconRepeat /> : <IconRepeatOff />}
            </Button>
          )}
          {!!allowMediaInfo && (
            <Button
              variant="link"
              aria-label="Media info"
              disabled={disableSecondaryControls}
              onClick={onShowMediaInfoClick}
              size="icon"
            >
              <IconInfoCircle />
            </Button>
          )}
          {!!allowDownload && (
            <Button
              variant="link"
              aria-label="Download"
              disabled={disableSecondaryControls}
              onClick={onDownloadClick}
              size="icon"
            >
              <IconDownload />
            </Button>
          )}
          {!!allowFullscreen && !isFullscreen && (
            <Button variant="link" aria-label="Enter fullscreen" onClick={handleFullscreenButtonClick} size="icon">
              <IconMaximize />
            </Button>
          )}
          {!!allowFullscreen && !!isFullscreen && (
            <Button variant="link" aria-label="Exit fullscreen" onClick={handleFullscreenButtonClick} size="icon">
              <IconMinimize />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default MediaPlayerControls;
