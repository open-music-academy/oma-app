import { Checkbox } from '../../components/checkbox.tsx';
import ColorPicker from '../../components/color-picker.tsx';
import Info from '../../components/info.tsx';
import { cn } from 'cn';
import { useTranslation } from 'react-i18next';
import React, { Fragment } from 'react';
import TrackMixerDisplay from '../../components/media-player/track-mixer-display.tsx';
import { DEFAULT_VOICE_VOLUME_VALUE } from './constants.ts';
import type { MeiVoice, VoiceVolumes } from './mei-voice-utils.ts';

export type MeiStudioVoiceToolsProps = {
  voices: MeiVoice[];
  hiddenVoices: string[];
  voiceVolumes: VoiceVolumes;
  highlightColor: string;
  onHiddenVoicesChange: (hiddenVoices: string[]) => void;
  onVoiceVolumesChange: (voiceVolumes: VoiceVolumes) => void;
  onHighlightColorChange: (color: string) => void;
  colorRowClassName?: string;
};

// Ear-training voice tools (hide-voice checkboxes, per-voice volume mixer, highlight color) -
// identical content and behavior in the editor and in the display's practice panel. Only the
// surrounding chrome differs (a Form.Item grid vs a plain flex panel), so callers wrap this in
// their own container.
function MeiStudioVoiceTools({
  voices,
  hiddenVoices,
  voiceVolumes,
  highlightColor,
  onHiddenVoicesChange,
  onVoiceVolumesChange,
  onHighlightColorChange,
  colorRowClassName = 'gap-3'
}: MeiStudioVoiceToolsProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-mei-studio');

  const handleVoiceVolumesChange = (newTrackVolumes: number[]) => {
    const newVoiceVolumes: VoiceVolumes = {};
    voices.forEach((voice, index) => {
      newVoiceVolumes[voice.key] = newTrackVolumes[index];
    });
    onVoiceVolumesChange(newVoiceVolumes);
  };

  const handleHiddenVoiceChange = (voiceKey: string, isHidden: boolean) => {
    onHiddenVoicesChange(isHidden ? [...hiddenVoices, voiceKey] : hiddenVoices.filter(key => key !== voiceKey));
  };

  const voiceMixerTracks = voices.map((voice, index) => ({
    key: voice.key,
    name: voice.label || t('voiceFallbackLabel', { voiceNumber: index + 1 })
  }));

  const voiceMixerVolumes = voices.map(voice => voiceVolumes[voice.key] ?? DEFAULT_VOICE_VOLUME_VALUE);

  return (
    <Fragment>
      <div className="flex flex-wrap gap-[100px]">
        <div className="flex flex-none flex-col gap-2.5">
          <Info tooltip={t('hiddenVoicesInfo')} iconAfterContent>
            {t('hiddenVoices')}
          </Info>
          <div className="inline-flex flex-col gap-2">
            {voices.map((voice, index) => (
              <Checkbox
                key={voice.key}
                checked={hiddenVoices.includes(voice.key)}
                onChange={event => handleHiddenVoiceChange(voice.key, event.target.checked)}
              >
                {voice.label || t('voiceFallbackLabel', { voiceNumber: index + 1 })}
              </Checkbox>
            ))}
          </div>
        </div>
        {!!voiceMixerTracks.length && (
          <div className="flex flex-none flex-col gap-2.5">
            <Info tooltip={t('voiceVolumesInfo')} iconAfterContent>
              {t('voiceVolumes')}
            </Info>
            <TrackMixerDisplay
              tracks={voiceMixerTracks}
              volumes={voiceMixerVolumes}
              volumePresets={[]}
              selectedVolumePresetIndex={0}
              onVolumesChange={handleVoiceVolumesChange}
              onSelectedVolumePresetIndexChange={() => {}}
            />
          </div>
        )}
      </div>
      <div className={cn('flex items-center', colorRowClassName)}>
        <span>{t('highlightColor')}</span>
        <ColorPicker
          inline
          allowCustomColor
          color={highlightColor}
          aria-label={t('highlightColor')}
          onChange={onHighlightColorChange}
        />
      </div>
    </Fragment>
  );
}

export default MeiStudioVoiceTools;
