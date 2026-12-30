import Info from '../info.tsx';
import { cn } from 'cn';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Select } from '../select.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import { IconSettings } from '../icons/icons.tsx';
import { useMediaDurations } from './media-hooks.ts';
import MediaVolumeSlider from './media-volume-slider.tsx';
import DimensionsProvider from '../dimensions-provider.tsx';
import VolumePresetsModal from './volume-presets-modal.tsx';
import { formatMillisecondsAsDuration } from '../../utils/media-utils.ts';
import type { MultitrackSource, VolumePreset } from './media-player-types.ts';

const ALLOWED_TRACK_BAR_OVERFLOW_IN_PX = 10;

// The volumes of a multitrack player's tracks in the selected volume preset, next to bars that compare the tracks'
// durations with the main track's

type TrackMixerEditorProps = {
  tracks: MultitrackSource[];
  volumePresets: VolumePreset[];
  onVolumePresetsChange: (volumePresets: VolumePreset[]) => void;
  selectedVolumePresetIndex: number;
  onSelectedVolumePresetIndexChange: (index: number) => void;
};

function TrackMixerEditor({
  tracks,
  volumePresets,
  onVolumePresetsChange,
  selectedVolumePresetIndex,
  onSelectedVolumePresetIndexChange
}: TrackMixerEditorProps) {
  const { t } = useTranslation('trackMixerEditor');
  const [isVolumePresetsModalOpen, setIsVolumePresetsModalOpen] = useState(false);
  const trackDurations = useMediaDurations(tracks.map(track => track.sourceUrl));

  const mainTrackPlaybackDurationInMs =
    (tracks[0].playbackRange[1] - tracks[0].playbackRange[0]) * trackDurations[0].duration;

  const calculateBarWidth = (containerWidth: number, trackIndex: number) => {
    const trackDuration = trackDurations[trackIndex].duration;

    if (!containerWidth || !trackDuration) {
      return 0;
    }

    const msToPxRatio = containerWidth / mainTrackPlaybackDurationInMs;
    const maxBarWidth = containerWidth + ALLOWED_TRACK_BAR_OVERFLOW_IN_PX;
    return Math.min(maxBarWidth, trackDuration * msToPxRatio);
  };

  const handleVolumePresetsSettingsClick = () => {
    setIsVolumePresetsModalOpen(true);
  };

  const handleVolumePresetsModalOk = (hasMadeChanges: boolean, updatedVolumePresets: VolumePreset[] | null) => {
    if (hasMadeChanges && updatedVolumePresets) {
      onSelectedVolumePresetIndexChange(0);
      onVolumePresetsChange(updatedVolumePresets);
    }
    setIsVolumePresetsModalOpen(false);
  };

  const handleVolumePresetsModalClose = () => {
    setIsVolumePresetsModalOpen(false);
  };

  const handleTrackVolumeChange = (newVolume: number, index: number) => {
    const newPresets = cloneDeep(volumePresets);
    newPresets[selectedVolumePresetIndex].tracks[index] = newVolume;
    onVolumePresetsChange(newPresets);
  };

  const trackInfos = tracks.map((track, index) => ({
    key: track.key,
    name: track.name,
    volume: volumePresets[selectedVolumePresetIndex].tracks[index],
    isMainTrack: index === 0,
    trackDurationInMs: index === 0 ? mainTrackPlaybackDurationInMs : trackDurations[index].duration,
    getBarWidth: (containerWidth: number) => calculateBarWidth(containerWidth, index),
    handleVolumeChange: (volume: number) => handleTrackVolumeChange(volume, index)
  }));

  return (
    <div>
      <div className="grid grid-cols-[auto_1fr] [align-items:end] [border-right:1px_dashed_var(--oma-border-dark)]">
        <div className="pr-content [border-right:1px_dashed_var(--oma-border-dark)]">
          <div className="flex flex-col">
            <div className="flex pl-5">
              <Info tooltip={t('volumePresetInfo')}>{t('common:volumePreset')}:</Info>
            </div>
            <div className="mx-0 mt-[5px] mb-[30px] grid grid-cols-[1fr_auto] gap-[5px]">
              <Select
                value={selectedVolumePresetIndex}
                options={volumePresets.map((preset, index) => ({ label: preset.name, value: index }))}
                onSelect={value => onSelectedVolumePresetIndexChange(Number(value))}
                aria-label="Volume preset"
                className="w-full"
              />
              <Tooltip title={t('common:edit')}>
                <Button aria-label="Volume presets" onClick={handleVolumePresetsSettingsClick} size="icon">
                  <IconSettings />
                </Button>
              </Tooltip>
            </div>
          </div>

          {trackInfos.map(trackInfo => (
            <div className="grid h-[35px] auto-cols-max grid-flow-col items-center gap-control" key={trackInfo.key}>
              <div className="w-[100px] truncate text-end">{trackInfo.name}</div>
              <div className="text-(length:--oma-font-size-sm)">
                <MediaVolumeSlider value={trackInfo.volume} onChange={trackInfo.handleVolumeChange} useValueLabel />
              </div>
            </div>
          ))}
        </div>
        <div>
          <div className="flex justify-end pr-[5px] text-(length:--oma-font-size-sm) italic phone-portrait:hidden">
            {t('trackDurations')}
          </div>
          <DimensionsProvider>
            {({ containerWidth }) =>
              trackInfos.map(trackInfo => (
                <div className="relative flex h-[35px] flex-col justify-center" key={trackInfo.key}>
                  {!!trackInfo.trackDurationInMs && (
                    <div
                      className={cn(
                        'absolute left-0 flex h-[18px] items-center justify-end overflow-x-hidden px-1 py-0 text-[10.8px] text-white',
                        trackInfo.isMainTrack ? 'bg-secondary-dark' : 'bg-primary'
                      )}
                      style={{ width: `${trackInfo.getBarWidth(containerWidth)}px` }}
                    >
                      {formatMillisecondsAsDuration(trackInfo.trackDurationInMs, { millisecondsLength: 1 })}
                    </div>
                  )}
                  {!trackInfo.trackDurationInMs && (
                    <span className="pl-[5px] text-(length:--oma-font-size-xs) text-foreground-secondary">
                      {t('noTrack')}
                    </span>
                  )}
                  <div className="absolute right-[-10px] h-[18px] w-2.5 [background:linear-gradient(to_left,#FFFFFF,transparent)]" />
                </div>
              ))
            }
          </DimensionsProvider>
        </div>
      </div>

      <VolumePresetsModal
        volumePresets={volumePresets}
        onOk={handleVolumePresetsModalOk}
        onClose={handleVolumePresetsModalClose}
        isOpen={isVolumePresetsModalOpen}
      />
    </div>
  );
}

export default TrackMixerEditor;
