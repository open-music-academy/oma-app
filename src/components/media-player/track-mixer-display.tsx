import { Select } from '../select.tsx';
import { Button } from '../ui/button.tsx';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import MediaVolumeSlider from './media-volume-slider.tsx';
import SoloIcon from '../icons/media-player/solo-icon.jsx';
import { replaceItemAt } from '../../utils/array-utils.ts';
import type { VolumePreset } from './media-player-types.ts';

// The volume sliders of a multitrack player's tracks, each with a solo button, and the selection of a volume preset

type TrackMixerDisplayProps = {
  tracks: { key: string; name: string }[];
  volumes: number[];
  volumePresets: VolumePreset[];
  selectedVolumePresetIndex: number;
  onVolumesChange: (volumes: number[]) => void;
  onSelectedVolumePresetIndexChange: (index: number) => void;
};

function TrackMixerDisplay({
  tracks,
  volumes,
  volumePresets,
  selectedVolumePresetIndex,
  onVolumesChange,
  onSelectedVolumePresetIndexChange
}: TrackMixerDisplayProps) {
  const { t } = useTranslation('trackMixerDisplay');

  const [currentSoloTrackKey, setCurrentSoloTrackKey] = useState<string | null>(null);
  const [preSoloTrackVolumes, setPreSoloTrackVolumes] = useState([...volumes]);

  const handleTrackSoloClick = (soloTrackKey: string, soloTrackIndex: number) => {
    if (soloTrackKey === currentSoloTrackKey) {
      const newVolumes = preSoloTrackVolumes.length ? [...preSoloTrackVolumes] : [...volumes];
      newVolumes[soloTrackIndex] = volumes[soloTrackIndex];
      setCurrentSoloTrackKey(null);
      onVolumesChange(newVolumes);
    } else {
      setPreSoloTrackVolumes([...volumes]);
      const newVolumes = volumes.map(() => 0);
      newVolumes[soloTrackIndex] = volumes[soloTrackIndex];
      setCurrentSoloTrackKey(soloTrackKey);
      onVolumesChange(newVolumes);
    }
  };

  const handleVolumePresetOptionSelect = (newIndex: number) => {
    setCurrentSoloTrackKey(null);
    setPreSoloTrackVolumes([]);
    onSelectedVolumePresetIndexChange(newIndex);
  };

  const handleVolumeChange = (newVolume: number, trackKey: string, trackIndex: number) => {
    if (!!currentSoloTrackKey && trackKey !== currentSoloTrackKey) {
      setCurrentSoloTrackKey(null);
      setPreSoloTrackVolumes([]);
    }
    onVolumesChange(replaceItemAt(volumes, newVolume, trackIndex));
  };

  return (
    <div>
      {volumePresets.length > 1 && (
        <div className="mb-2.5 flex items-center justify-end">
          <span>{`${t('common:volumePreset')}:`}</span>
          <Select
            aria-label="Volume preset"
            variant="borderless"
            placement="bottomRight"
            popupMatchSelectWidth={false}
            value={selectedVolumePresetIndex}
            options={volumePresets.map((preset, index) => ({ label: preset.name, value: index }))}
            onSelect={value => handleVolumePresetOptionSelect(Number(value))}
            className="max-w-[200px] underline"
          />
        </div>
      )}
      <div className="-mt-2.5 -ml-2.5 flex flex-wrap *:mt-2.5 *:ml-2.5">
        {tracks.map((track, trackIndex) => (
          <div key={track.key} className="w-[60px] select-none">
            <div>
              <MediaVolumeSlider
                orientation="vertical"
                value={volumes[trackIndex]}
                onChange={newValue => handleVolumeChange(newValue, track.key, trackIndex)}
              />
              {tracks.length > 1 && (
                <div className="flex w-full justify-center">
                  <Button
                    variant="link"
                    aria-label="Solo"
                    aria-pressed={currentSoloTrackKey === track.key}
                    disabled={!!currentSoloTrackKey && currentSoloTrackKey !== track.key}
                    onClick={() => handleTrackSoloClick(track.key, trackIndex)}
                    size="icon"
                  >
                    <SoloIcon />
                  </Button>
                </div>
              )}
            </div>
            <div className="line-clamp-2 text-center text-[length:75%] leading-narrow-em">
              {track.name || t('trackNumberLabel', { trackNumber: trackIndex + 1 })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TrackMixerDisplay;
