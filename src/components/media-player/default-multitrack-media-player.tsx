import { Spin } from '../spin.tsx';
import MediaPlayer from './media-player.tsx';
import { useIsIOS } from '../../ui/hooks.js';
import { useTranslation } from 'react-i18next';
import cloneDeep from '../../utils/clone-deep.js';
import TrackMixerDisplay from './track-mixer-display.tsx';
import EmptyState, { EMPTY_STATE_STATUS } from '../empty-state.tsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import MediaPlayerControls, { MEDIA_PLAYER_CONTROLS_STATE } from './media-player-controls.tsx';
import { DEFAULT_MEDIA_PLAYBACK_RATE, MEDIA_ASPECT_RATIO, MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import { noop } from '../../utils/noop.ts';
import { cn } from 'cn';
import type { MediaPlayerApiRef, MultitrackSource, VolumePreset } from './media-player-types.ts';

// Plays several files at the same time, each with a media element of its own: the first track is the main track, whose
// player shows the screen, the progress bar and the controls.

type SourceIdentity = Omit<MultitrackSource, 'name'>;

type TrackState = MultitrackSource & {
  isMainTrack: boolean;
  isReady: boolean;
  durationInMilliseconds: number;
};

type DefaultMultitrackMediaPlayerProps = {
  allowFullscreen?: boolean;
  allowLoop?: boolean;
  allowPlaybackRate?: boolean;
  aspectRatio?: string;
  // For a player inside the content of another player: no box of its own
  embedded?: boolean;
  initialVolume?: number;
  posterImageUrl?: string | null;
  screenWidth?: number;
  // Selects the preset from outside; otherwise the track mixer selects it
  selectedVolumePresetIndex?: number | null;
  showTrackMixer?: boolean;
  showVideo?: boolean;
  sources: MultitrackSource[];
  volumePresets: VolumePreset[];
  onEnded?: () => void;
  onPause?: () => void;
  onPlay?: () => void;
};

const sourcesCanBeConsideredEqual = (sources1: SourceIdentity[] | null, sources2: SourceIdentity[] | null) => {
  if (!sources1 || !sources2 || sources1 === sources2) {
    return sources1 === sources2;
  }

  return (
    sources1.length === sources2.length
    && sources1.every((track1, index) => {
      const track2 = sources2[index];
      return (
        track1.key === track2.key
        && track1.sourceUrl === track2.sourceUrl
        && track1.playbackRange[0] === track2.playbackRange[0]
        && track1.playbackRange[1] === track2.playbackRange[1]
      );
    })
  );
};

function DefaultMultitrackMediaPlayer({
  allowFullscreen = false,
  allowLoop = false,
  allowPlaybackRate = false,
  aspectRatio = MEDIA_ASPECT_RATIO.sixteenToNine,
  embedded = false,
  initialVolume = 1,
  posterImageUrl = null,
  screenWidth = 100,
  selectedVolumePresetIndex = null,
  showTrackMixer = false,
  showVideo = false,
  sources,
  volumePresets,
  onEnded = noop,
  onPause = noop,
  onPlay = noop
}: DefaultMultitrackMediaPlayerProps) {
  const [isSeeking, setIsSeeking] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopMedia, setLoopMedia] = useState(false);
  const [trackStates, setTrackStates] = useState<TrackState[]>([]);
  const [lastSources, setLastSources] = useState<MultitrackSource[] | null>(null);
  const [trackVolumes, setTrackVolumes] = useState<number[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mixVolume, setMixVolume] = useState(initialVolume);
  const [playedMilliseconds, setPlayedMilliseconds] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(DEFAULT_MEDIA_PLAYBACK_RATE);
  const [internalSelectedVolumePresetIndex, setInternalSelectedVolumePresetIndex] = useState(0);

  const screenMode = showVideo ? MEDIA_SCREEN_MODE.video : MEDIA_SCREEN_MODE.none;
  const appliedSelectedVolumePresetIndex = selectedVolumePresetIndex ?? internalSelectedVolumePresetIndex;

  const isReady = useMemo(() => {
    return !sources.length || trackStates.every(ts => ts.isReady);
  }, [sources, trackStates]);

  const isIOS = useIsIOS();
  const trackRefs = useRef<Record<string, MediaPlayerApiRef>>({});
  const { t } = useTranslation('defaultMultitrackMediaPlayer');

  const getTrackRef = (key: string) => {
    let trackRef = trackRefs.current[key];
    if (!trackRef) {
      trackRef = { current: null };
      trackRefs.current[key] = trackRef;
    }
    return trackRef;
  };

  useEffect(() => {
    setMixVolume(initialVolume);
  }, [initialVolume]);

  useEffect(() => {
    if (sourcesCanBeConsideredEqual(sources, lastSources)) {
      return;
    }

    setPlaybackRate(1);
    setLastSources(sources);

    setTrackStates(prevStates => {
      const newStates = sources.map((track, index) => {
        const prevState = prevStates.find(oldTrack => sourcesCanBeConsideredEqual([oldTrack], [track]));

        return {
          key: track.key,
          name: track.name,
          sourceUrl: track.sourceUrl,
          playbackRange: track.playbackRange,
          isMainTrack: index === 0,
          isReady: prevState?.isReady || false,
          durationInMilliseconds: prevState?.durationInMilliseconds || 0
        };
      });

      return newStates;
    });
  }, [sources, lastSources]);

  useEffect(() => {
    const currentKeys = trackStates.map(trackState => trackState.key);
    trackRefs.current = Object.fromEntries(
      Object.entries(trackRefs.current).filter(([key]) => currentKeys.includes(key))
    );
  }, [trackStates]);

  useEffect(() => {
    setTrackVolumes(volumePresets[appliedSelectedVolumePresetIndex].tracks);
  }, [volumePresets, appliedSelectedVolumePresetIndex]);

  const triggerPlayMainTrack = () => {
    const mainTrack = trackStates.find(trackState => trackState.isMainTrack);
    if (mainTrack) {
      getTrackRef(mainTrack.key).current?.play();
    }
  };

  const triggerPlayAll = () => {
    trackStates.forEach(trackState => {
      if (trackState.isMainTrack || playedMilliseconds < trackState.durationInMilliseconds) {
        getTrackRef(trackState.key).current?.play();
      }
    });
  };

  const triggerPauseAll = () => {
    Object.values(trackRefs.current).forEach(trackRef => trackRef.current?.pause());
  };

  const triggerStopAllSecondaryTracks = () => {
    trackStates.forEach(trackState => {
      if (!trackState.isMainTrack) {
        getTrackRef(trackState.key).current?.stop();
      }
    });
  };

  const handleReady = (key: string) => {
    setTrackStates(previousTrackStates => {
      const newTrackStates = cloneDeep(previousTrackStates);
      const trackState = newTrackStates.find(ts => ts.key === key);
      if (trackState) {
        trackState.isReady = true;
      }
      return newTrackStates;
    });
  };

  const handleDuration = (newDurationInMilliseconds: number, key: string) => {
    setTrackStates(previousTrackStates => {
      const newTrackStates = cloneDeep(previousTrackStates);
      const trackState = newTrackStates.find(ts => ts.key === key);
      if (trackState) {
        trackState.durationInMilliseconds = newDurationInMilliseconds;
      }
      return newTrackStates;
    });
  };

  const handleMainTrackProgress = (newProgressInMilliseconds: number) => {
    setPlayedMilliseconds(newProgressInMilliseconds);

    if (isSeeking) {
      trackStates.forEach(trackState => {
        if (!trackState.isMainTrack) {
          getTrackRef(trackState.key).current?.seekToTimecode(newProgressInMilliseconds);
        }
      });
    }
  };

  const handleMainTrackPlay = () => {
    onPlay();
    triggerPlayAll();
    setIsPlaying(true);
  };

  const handleMainTrackPause = () => {
    onPause();
    triggerPauseAll();
    setIsPlaying(false);
  };

  const handleMainTrackEnded = () => {
    onEnded();
    setIsPlaying(false);
    // Stop only secondary tracks, as to not reset progress to 0.
    // Main track is internally (at player level) paused within range, not stopped.
    triggerStopAllSecondaryTracks();

    if (loopMedia) {
      // As the secondary tracks have not yet been stopped during this tick
      // we have to re-start everything on the next tick only.
      setTimeout(() => triggerPlayMainTrack(), 0);
    }
  };

  const handleMainTrackSeekStart = () => {
    setIsSeeking(true);
  };

  const handleMainTrackSeekEnd = () => {
    setIsSeeking(false);
  };

  const handleEnterFullscreen = () => {
    setIsFullscreen(true);
  };

  const handleExitFullscreen = () => {
    setIsFullscreen(false);
  };

  const handleFullscreenChange = (newIsFullscreen: boolean) => {
    const mainTrack = trackStates.find(trackState => trackState.isMainTrack);
    const fullscreen = mainTrack ? getTrackRef(mainTrack.key).current?.fullscreen : null;

    if (newIsFullscreen) {
      fullscreen?.enter();
    } else {
      fullscreen?.exit();
    }
  };

  const renderControls = () => {
    const canEnterFullscreen = screenMode === MEDIA_SCREEN_MODE.video && allowFullscreen;

    return (
      <div>
        <MediaPlayerControls
          allowLoop={allowLoop}
          allowFullscreen={canEnterFullscreen}
          allowPlaybackRate={allowPlaybackRate}
          volume={mixVolume}
          loopMedia={loopMedia}
          isFullscreen={isFullscreen}
          state={isPlaying ? MEDIA_PLAYER_CONTROLS_STATE.playing : MEDIA_PLAYER_CONTROLS_STATE.paused}
          playbackRate={playbackRate}
          playedMilliseconds={playedMilliseconds}
          durationInMilliseconds={trackStates[0]?.durationInMilliseconds || 0}
          onVolumeChange={setMixVolume}
          onPlayClick={triggerPlayAll}
          onPauseClick={triggerPauseAll}
          onPlaybackRateChange={setPlaybackRate}
          onLoopMediaChange={setLoopMedia}
          onFullscreenChange={canEnterFullscreen ? handleFullscreenChange : undefined}
        />
        {!!showTrackMixer && trackStates.length > 1 && (
          <div className="mt-[15px] pt-[15px] [border-top:1px_solid_#D7D7D7]">
            <TrackMixerDisplay
              tracks={trackStates}
              volumes={trackVolumes}
              volumePresets={volumePresets}
              selectedVolumePresetIndex={appliedSelectedVolumePresetIndex}
              onVolumesChange={setTrackVolumes}
              onSelectedVolumePresetIndexChange={setInternalSelectedVolumePresetIndex}
            />
          </div>
        )}
        {!isReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--oma-background-light)_80%,transparent)]">
            <Spin size="large" />
          </div>
        )}
      </div>
    );
  };

  const allSourcesAreSet = trackStates.every(trackState => !!trackState.sourceUrl);

  if (isIOS) {
    return (
      <div className={cn('relative', embedded && '-mx-content -mb-content')}>
        <EmptyState
          title={t('playerNotSupportedTitle')}
          subtitle={t('common:playerNotSupportedOnIOS')}
          status={EMPTY_STATE_STATUS.error}
        />
      </div>
    );
  }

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

  return (
    <div>
      {trackStates.map((trackState, trackIndex) => (
        <MediaPlayer
          key={trackState.key}
          allowFullscreen={screenMode === MEDIA_SCREEN_MODE.video && allowFullscreen}
          aspectRatio={aspectRatio}
          embedded={embedded}
          playbackRange={trackState.playbackRange}
          playbackRate={playbackRate}
          posterImageUrl={posterImageUrl}
          preload
          mediaPlayerRef={getTrackRef(trackState.key)}
          renderControls={trackState.isMainTrack ? renderControls : () => null}
          renderProgressBar={trackState.isMainTrack ? null : () => null}
          screenMode={trackState.isMainTrack ? screenMode : MEDIA_SCREEN_MODE.none}
          screenWidth={screenWidth}
          sourceUrl={trackState.sourceUrl}
          volume={mixVolume * trackVolumes[trackIndex]}
          onDuration={value => handleDuration(value, trackState.key)}
          onEnded={() => (trackState.isMainTrack ? handleMainTrackEnded() : null)}
          onEnterFullscreen={() => (trackState.isMainTrack ? handleEnterFullscreen() : null)}
          onExitFullscreen={() => (trackState.isMainTrack ? handleExitFullscreen() : null)}
          onPause={() => (trackState.isMainTrack ? handleMainTrackPause() : null)}
          onPlay={() => (trackState.isMainTrack ? handleMainTrackPlay() : null)}
          onProgress={value => (trackState.isMainTrack ? handleMainTrackProgress(value) : null)}
          onReady={() => handleReady(trackState.key)}
          onSeekEnd={() => (trackState.isMainTrack ? handleMainTrackSeekEnd() : null)}
          onSeekStart={() => (trackState.isMainTrack ? handleMainTrackSeekStart() : null)}
        />
      ))}
    </div>
  );
}

export default DefaultMultitrackMediaPlayer;
