import { Button } from '../ui/button.tsx';
import deepEqual from 'fast-deep-equal';
import Logger from '../../common/logger.js';
import { useTranslation } from 'react-i18next';
import { LoadMusicIcon, IconLoader2 } from '../icons/icons.tsx';
import { handleError } from '../../ui/error-helper.js';
import TrackMixerDisplay from './track-mixer-display.tsx';
import { useOnComponentUnmount } from '../../ui/hooks.js';
import EmptyState, { EMPTY_STATE_STATUS } from '../empty-state.tsx';
import MediaPlayerProgressBar from './media-player-progress-bar.tsx';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMediaDownloader, useRunningAudioContextProvider } from './media-hooks.js';
import { MultitrackAudioPlayer, PLAY_STATE, STATE } from '../../utils/multitrack-audio-player/index.js';
import MediaPlayerControls, { MEDIA_PLAYER_CONTROLS_STATE } from './media-player-controls.tsx';
import { cn } from 'cn';
import type { MultitrackSource, VolumePreset } from './media-player-types.ts';

const logger = new Logger(import.meta.url);

// Plays several files in exact sync: it loads and decodes them completely and plays them through the Web Audio API
// (src/utils/multitrack-audio-player), so it has no screen and no playback rate.

type PlayerConfiguration = ReturnType<typeof createPlayerConfiguration>;
type TrackConfiguration = PlayerConfiguration['trackConfiguration'];

type PreciseMultitrackMediaPlayerProps = {
  allowLoop?: boolean;
  // For a player inside the content of another player: covers that content's padding
  embedded?: boolean;
  initialVolume?: number;
  // Selects the preset from outside; otherwise the track mixer selects it
  selectedVolumePresetIndex?: number | null;
  showTrackMixer?: boolean;
  sources: MultitrackSource[];
  volumePresets: VolumePreset[];
};

const tracksCanBeConsideredEqual = (
  config1: TrackConfiguration | null | undefined,
  config2: TrackConfiguration | null | undefined
) => {
  if (!config1 || !config2 || config1 === config2) {
    return config1 === config2;
  }

  return (
    config1.tracks.length === config2.tracks.length
    && config1.tracks.every((track1, index) => {
      const track2 = config2.tracks[index];
      return (
        track1.customProps.key === track2.customProps.key
        && track1.sourceUrl === track2.sourceUrl
        && track1.playbackRange[0] === track2.playbackRange[0]
        && track1.playbackRange[1] === track2.playbackRange[1]
        && deepEqual(track1.customProps, track2.customProps)
      );
    })
  );
};

const adjustPlayerGainValues = (oldPlayer: MultitrackAudioPlayer, newPlayerConfiguration: PlayerConfiguration) => {
  oldPlayer.gainParams = newPlayerConfiguration.gainParams;
  for (let i = 0; i < oldPlayer.tracks.length; i += 1) {
    oldPlayer.tracks[i].gainParams = newPlayerConfiguration.trackConfiguration.tracks[i].gainParams;
  }
};

const createPlayerConfiguration = ({
  sources,
  mixVolume,
  trackVolumes,
  mediaDownloader,
  audioContextProvider
}: {
  sources: MultitrackSource[];
  mixVolume: number;
  trackVolumes: number[];
  mediaDownloader: ReturnType<typeof useMediaDownloader>;
  audioContextProvider: ReturnType<typeof useRunningAudioContextProvider>;
}) => {
  return {
    trackConfiguration: {
      tracks: sources.map((source, sourceIndex) => ({
        sourceUrl: source.sourceUrl,
        playbackRange: source.playbackRange,
        gainParams: { gain: trackVolumes[sourceIndex] ?? 1, mute: false },
        customProps: {
          key: source.key,
          name: source.name,
          isMainTrack: sourceIndex === 0
        }
      })),
      soloTrackIndex: -1
    },
    autoInitialize: true,
    autoRewind: true,
    gainParams: { gain: mixVolume, mute: false },
    mediaDownloader,
    audioContextProvider
  };
};

function PreciseMultitrackMediaPlayer({
  allowLoop = false,
  embedded = false,
  initialVolume = 1,
  selectedVolumePresetIndex = null,
  showTrackMixer = false,
  sources,
  volumePresets
}: PreciseMultitrackMediaPlayerProps) {
  const [, setSemaphore] = useState(0);
  const mediaDownloader = useMediaDownloader();
  const [mixVolume, setMixVolume] = useState(initialVolume);
  const { t } = useTranslation('preciseMultitrackMediaPlayer');
  const audioContextProvider = useRunningAudioContextProvider();
  const [internalSelectedVolumePresetIndex, setInternalSelectedVolumePresetIndex] = useState(0);

  const appliedSelectedVolumePresetIndex = selectedVolumePresetIndex ?? internalSelectedVolumePresetIndex;
  const [trackVolumes, setTrackVolumes] = useState(volumePresets[appliedSelectedVolumePresetIndex].tracks);

  const currentPlayerRef = useRef<MultitrackAudioPlayer | null>(null);
  const currentPlayer = currentPlayerRef.current;
  const wasCurrentPlayerLoadClicked = useRef(false);

  const handleVolumeChange = (newVolume: number) => {
    setMixVolume(newVolume);
    if (currentPlayer) {
      currentPlayer.gainParams = { ...currentPlayer.gainParams, gain: newVolume };
    }
  };

  const handlePlayerStateChanged = useCallback(
    (newState: string) => {
      if (newState === STATE.initialized && wasCurrentPlayerLoadClicked.current) {
        currentPlayerRef.current?.load();
      }

      if (newState === STATE.faulted) {
        const error = currentPlayerRef.current?.error;
        handleError({ message: error?.message ?? '', error, logger, t });
      }

      setSemaphore(oldValue => oldValue + 1);
    },
    [t]
  );

  const handlePlayerPlayStateChanged = useCallback(() => {
    setSemaphore(oldValue => oldValue + 1);
  }, []);

  const handlePlayerPositionChanged = useCallback(() => {
    setSemaphore(oldValue => oldValue + 1);
  }, []);

  useEffect(() => {
    setMixVolume(initialVolume);
  }, [initialVolume]);

  useEffect(() => {
    setTrackVolumes(volumePresets[appliedSelectedVolumePresetIndex].tracks);
  }, [appliedSelectedVolumePresetIndex, volumePresets]);

  const [playerConfiguration, setPlayerConfiguration] = useState(
    createPlayerConfiguration({
      sources,
      mixVolume,
      trackVolumes,
      mediaDownloader,
      audioContextProvider
    })
  );

  useEffect(() => {
    const newPlayerConfig = createPlayerConfiguration({
      sources,
      mixVolume,
      trackVolumes,
      mediaDownloader,
      audioContextProvider
    });

    setPlayerConfiguration(newPlayerConfig);
  }, [sources, mixVolume, trackVolumes, mediaDownloader, audioContextProvider]);

  useEffect(() => {
    const oldPlayer = currentPlayerRef.current;
    const oldTrackConfiguration = oldPlayer?.trackConfiguration;
    const newTrackConfiguration = playerConfiguration.trackConfiguration;
    if (oldPlayer && tracksCanBeConsideredEqual(oldTrackConfiguration, newTrackConfiguration)) {
      adjustPlayerGainValues(oldPlayer, playerConfiguration);
      return;
    }

    if (oldPlayer) {
      setTimeout(() => oldPlayer.dispose(), 0);
    }

    currentPlayerRef.current = new MultitrackAudioPlayer({
      ...playerConfiguration,
      // The player is JavaScript, its default callback has no parameter
      onStateChanged: handlePlayerStateChanged as () => void,
      onPlayStateChanged: handlePlayerPlayStateChanged,
      onPositionChanged: handlePlayerPositionChanged
    });

    wasCurrentPlayerLoadClicked.current = false;
  }, [playerConfiguration, handlePlayerPlayStateChanged, handlePlayerPositionChanged, handlePlayerStateChanged]);

  useOnComponentUnmount(() => {
    currentPlayer?.dispose();
  });

  const handleVolumesChange = (newVolumes: number[]) => {
    setTrackVolumes(newVolumes);

    if (!currentPlayer) {
      return;
    }

    for (let i = 0; i < currentPlayer.tracks.length; i += 1) {
      currentPlayer.tracks[i].gainParams = {
        ...currentPlayer.tracks[i].gainParams,
        gain: newVolumes[i]
      };
    }
  };

  const handleSelectedVolumePresetIndexChange = (newIndex: number) => {
    setInternalSelectedVolumePresetIndex(newIndex);
  };

  const handleLoadClick = () => {
    wasCurrentPlayerLoadClicked.current = true;

    if (!audioContextProvider.value) {
      audioContextProvider.resume();
    }

    if (currentPlayer?.state === STATE.initialized) {
      currentPlayer.load();
    }
  };

  const handlePlayClick = () => {
    if (currentPlayer?.state === STATE.ready) {
      currentPlayer.start();
    }
  };

  const handlePauseClick = () => {
    currentPlayer?.pause();
  };

  const handleLoopMediaChange = (newLoopMedia: boolean) => {
    if (currentPlayer) {
      currentPlayer.loop = newLoopMedia;
    }
    setSemaphore(oldValue => oldValue + 1);
  };

  const handleSeek = (newPositionInMs: number) => {
    if (currentPlayer) {
      currentPlayer.position = newPositionInMs / 1000;
    }
  };

  const allSourcesAreSet = sources.every(source => !!source.sourceUrl);

  if (!allSourcesAreSet) {
    return (
      <div className={cn('relative', embedded && '-mx-content -mb-content')}>
        <EmptyState
          title={t('common:cannotPlayMediaEmptyStateTitle')}
          subtitle={t('emptyStateSubtitle')}
          status={EMPTY_STATE_STATUS.error}
        />
      </div>
    );
  }

  const mediaPlayerControlsState =
    currentPlayer?.playState === PLAY_STATE.started
      ? MEDIA_PLAYER_CONTROLS_STATE.playing
      : MEDIA_PLAYER_CONTROLS_STATE.paused;

  const loopMedia = currentPlayer?.loop || false;
  const durationInMilliseconds = (currentPlayer?.duration || 0) * 1000;
  const playedMilliseconds = (currentPlayer?.position || 0) * 1000;
  const trackStates =
    currentPlayer?.tracks.map((track: { customProps: { key: string; name: string } }) => track.customProps) || [];
  const overlayStates = [STATE.created, STATE.initializing, STATE.initialized, STATE.loading];

  return (
    <div className={cn('relative rounded-md bg-background-light p-content', embedded && '-mx-content -mb-content')}>
      <MediaPlayerProgressBar
        durationInMilliseconds={durationInMilliseconds}
        playedMilliseconds={playedMilliseconds}
        onSeek={handleSeek}
      />
      <MediaPlayerControls
        allowLoop={allowLoop}
        volume={mixVolume}
        loopMedia={loopMedia}
        state={mediaPlayerControlsState}
        playedMilliseconds={playedMilliseconds}
        durationInMilliseconds={durationInMilliseconds}
        onVolumeChange={handleVolumeChange}
        onPlayClick={handlePlayClick}
        onPauseClick={handlePauseClick}
        onLoopMediaChange={handleLoopMediaChange}
      />
      {!!showTrackMixer && trackStates.length > 1 && (
        <div className="mt-[15px] pt-[15px] [border-top:1px_solid_#D7D7D7]">
          <TrackMixerDisplay
            tracks={trackStates}
            volumes={trackVolumes}
            volumePresets={volumePresets}
            selectedVolumePresetIndex={appliedSelectedVolumePresetIndex}
            onVolumesChange={handleVolumesChange}
            onSelectedVolumePresetIndexChange={handleSelectedVolumePresetIndexChange}
          />
        </div>
      )}
      {!!currentPlayer && overlayStates.includes(currentPlayer.state) && (
        <div className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--oma-background-light)_80%,transparent)] rounded-md [border:1px_solid_var(--oma-border)]">
          <Button size="lg" onClick={handleLoadClick} disabled={currentPlayer.state === STATE.loading}>
            {currentPlayer.state === STATE.loading ? <IconLoader2 spin /> : <LoadMusicIcon />}
            {t('loadButtonText')}
          </Button>
        </div>
      )}
    </div>
  );
}

export default PreciseMultitrackMediaPlayer;
