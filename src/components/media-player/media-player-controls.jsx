import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Dropdown } from '../dropdown.tsx';
import { Button } from '../ui/button.tsx';
import { useIsIOS } from '../../ui/hooks.js';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useId } from 'react';
import { useNumberFormat } from '../locale-context.jsx';
import MediaVolumeSlider from './media-volume-slider.jsx';
import PlayIcon from '../icons/media-player/play-icon.jsx';
import PauseIcon from '../icons/media-player/pause-icon.jsx';
import { formatMillisecondsAsDuration } from '../../utils/media-utils.js';
import { MEDIA_SCREEN_MODE, DEFAULT_MEDIA_PLAYBACK_RATE, MEDIA_PLAYBACK_RATES } from '../../domain/constants.js';
import {
  DownloadIcon,
  EnterFullscreenIcon,
  ExitFullscreenIcon,
  InfoIcon,
  PlaybackRateIcon,
  RepeatIcon,
  RepeatOffIcon,
  SpinIcon,
  CheckMarkIcon
} from '../icons/icons.tsx';
import { noop } from '../../utils/noop.ts';

export const MEDIA_PLAYER_CONTROLS_STATE = {
  paused: 'paused',
  playing: 'playing',
  loading: 'loading',
  waiting: 'waiting',
  disabled: 'disabled'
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
  screenMode = MEDIA_SCREEN_MODE.none,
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
}) {
  const isIOS = useIsIOS();
  const componentInstanceId = useId();
  const formatNumber = useNumberFormat();
  const { t } = useTranslation('mediaPlayerControls');

  const handlePlaybackRateMenuItemClick = key => {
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
            {rate === playbackRate && <CheckMarkIcon aria-label="check" />}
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
        <Button variant="link" size="icon-lg" onClick={onPlayClick}>
          <PlayIcon />
        </Button>
      );
      disableSecondaryControls = false;
      break;
    case MEDIA_PLAYER_CONTROLS_STATE.playing:
      primaryButton = (
        <Button variant="link" size="icon-lg" onClick={onPauseClick}>
          <PauseIcon />
        </Button>
      );
      disableSecondaryControls = false;
      break;
    case MEDIA_PLAYER_CONTROLS_STATE.loading:
      primaryButton = (
        <Button variant="link" size="icon-lg">
          <SpinIcon className="animate-[spin_2s_infinite_linear]" />
        </Button>
      );
      disableSecondaryControls = true;
      break;
    case MEDIA_PLAYER_CONTROLS_STATE.waiting:
      primaryButton = (
        <Button variant="link" size="icon-lg" onClick={onPlayClick}>
          <PlayIcon />
        </Button>
      );
      disableSecondaryControls = true;
      break;
    case MEDIA_PLAYER_CONTROLS_STATE.disabled:
      primaryButton = (
        <Button variant="link" size="icon-lg" disabled>
          <PlayIcon />
        </Button>
      );
      disableSecondaryControls = true;
      break;
    default:
      throw new Error(`Invalid media player control state '${state}'`);
  }

  const mainClasses = classNames('MediaPlayerControls flex items-start justify-between', {
    'MediaPlayerControls--noScreen': screenMode === MEDIA_SCREEN_MODE.none
  });

  return (
    <div id={componentInstanceId} className={mainClasses}>
      <div className="MediaPlayerControls-controlsGroup flex flex-wrap items-center justify-start">
        {primaryButton}
        {!isIOS && (
          <div className="mr-[15px] phone-portrait:hidden">
            <MediaVolumeSlider value={volume} disabled={disableSecondaryControls} onChange={onVolumeChange} />
          </div>
        )}
        <div className="MediaPlayerControls-timeDisplay px-[6px] py-0">{renderTimeDisplay()}</div>
      </div>
      <div className="MediaPlayerControls-controlsGroup flex flex-wrap items-center justify-start">
        <div>
          {!!allowPlaybackRate && (
            <Dropdown
              placement="top"
              getContainer={() => document.getElementById(componentInstanceId)}
              disabled={disableSecondaryControls}
              items={getPlaybackRateMenuItems()}
              onSelect={handlePlaybackRateMenuItemClick}
            >
              <Button variant="link" disabled={disableSecondaryControls}>
                {playbackRate === DEFAULT_MEDIA_PLAYBACK_RATE ? <PlaybackRateIcon /> : null}
                {playbackRate === DEFAULT_MEDIA_PLAYBACK_RATE ? null : renderMediaPlaybackRate()}
              </Button>
            </Dropdown>
          )}
          {!!allowLoop && (
            <Button
              variant="link"
              disabled={disableSecondaryControls}
              onClick={handleLoopToggleButtonClick}
              size="icon"
            >
              {loopMedia ? <RepeatIcon /> : <RepeatOffIcon />}
            </Button>
          )}
          {!!allowMediaInfo && (
            <Button variant="link" disabled={disableSecondaryControls} onClick={onShowMediaInfoClick} size="icon">
              <InfoIcon />
            </Button>
          )}
          {!!allowDownload && (
            <Button variant="link" disabled={disableSecondaryControls} onClick={onDownloadClick} size="icon">
              <DownloadIcon />
            </Button>
          )}
          {!!allowFullscreen && !isFullscreen && (
            <Button variant="link" onClick={handleFullscreenButtonClick} size="icon">
              <EnterFullscreenIcon />
            </Button>
          )}
          {!!allowFullscreen && !!isFullscreen && (
            <Button variant="link" onClick={handleFullscreenButtonClick} size="icon">
              <ExitFullscreenIcon />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

MediaPlayerControls.propTypes = {
  allowDownload: PropTypes.bool,
  allowFullscreen: PropTypes.bool,
  allowLoop: PropTypes.bool,
  allowPlaybackRate: PropTypes.bool,
  allowMediaInfo: PropTypes.bool,
  durationInMilliseconds: PropTypes.number,
  isFullscreen: PropTypes.bool,
  millisecondsLength: PropTypes.number,
  playedMilliseconds: PropTypes.number,
  screenMode: PropTypes.oneOf(Object.values(MEDIA_SCREEN_MODE)),
  state: PropTypes.oneOf(Object.values(MEDIA_PLAYER_CONTROLS_STATE)),
  volume: PropTypes.number,
  loopMedia: PropTypes.bool,
  playbackRate: PropTypes.oneOf(MEDIA_PLAYBACK_RATES),
  onShowMediaInfoClick: PropTypes.func,
  onDownloadClick: PropTypes.func,
  onFullscreenChange: PropTypes.func,
  onPauseClick: PropTypes.func,
  onPlayClick: PropTypes.func,
  onPlaybackRateChange: PropTypes.func,
  onLoopMediaChange: PropTypes.func,
  onVolumeChange: PropTypes.func
};

export default MediaPlayerControls;
