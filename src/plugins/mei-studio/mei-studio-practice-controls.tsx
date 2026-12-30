import { Switch } from '../../components/switch.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Divider } from '../../components/divider.tsx';
import Info from '../../components/info.tsx';
import { IconSettings } from '../../components/icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useState } from 'react';
import StepSlider from '../../components/step-slider.tsx';
import MeiStudioVoiceTools from './mei-studio-voice-tools.tsx';
import type { MeiStudioVoiceToolsProps } from './mei-studio-voice-tools.tsx';
import { usePercentageFormat } from '../../components/locale-context.jsx';
import { MAX_TEMPO_VALUE, MIN_TEMPO_VALUE } from './constants.ts';

type MeiStudioPracticeControlsProps = Omit<MeiStudioVoiceToolsProps, 'colorRowClassName'> & {
  playbackEnabled: boolean;
  tempo: number;
  removeSilence: boolean;
  onTempoChange: (tempo: number) => void;
  onTempoChangeComplete: (tempo: number) => void;
  onRemoveSilenceChange: (removeSilence: boolean) => void;
};

// Practice-only controls shown in the display (never persisted to content, reset on reload) -
// lets learners adjust playback (tempo, remove silence) and, while ear training is enabled,
// per-voice volume/highlight color and hiding voices from the notation, without needing edit
// access. Only the values, never the source file, can be changed here - picking a different MEI
// file stays an editor-only action.
function MeiStudioPracticeControls({
  voices,
  playbackEnabled,
  tempo,
  removeSilence,
  voiceVolumes,
  highlightColor,
  hiddenVoices,
  onTempoChange,
  onTempoChangeComplete,
  onRemoveSilenceChange,
  onVoiceVolumesChange,
  onHighlightColorChange,
  onHiddenVoicesChange
}: MeiStudioPracticeControlsProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-mei-studio');
  const percentageFormatter = usePercentageFormat();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mt-content">
      <Button variant="ghost" size="sm" onClick={() => setIsOpen(previousValue => !previousValue)}>
        <IconSettings />
        {t('practiceControls')}
      </Button>
      {!!isOpen && (
        <div className="mt-1 flex max-w-full flex-col gap-6 rounded-md px-7 py-6 [border:1px_solid_var(--oma-border)]">
          <div className="text-[12px] italic opacity-[0.65]">{t('practiceControlsRerenderHint')}</div>
          <div className="flex flex-col gap-3.5">
            <div className="font-bold">{t('playbackSettings')}</div>
            <div className="flex flex-col gap-2.5">
              <Info tooltip={t('tempoInfo')} iconAfterContent>
                {t('tempo')}
              </Info>
              <StepSlider
                step={0.05}
                value={tempo}
                marksStep={0.25}
                labelsStep={0.25}
                min={MIN_TEMPO_VALUE}
                max={MAX_TEMPO_VALUE}
                onChange={onTempoChange}
                onChangeComplete={onTempoChangeComplete}
                formatter={percentageFormatter}
              />
            </div>
            <div className="flex items-center gap-3">
              <Info tooltip={t('removeSilenceInfo')} iconAfterContent>
                {t('removeSilence')}
              </Info>
              <Switch checked={removeSilence} onChange={onRemoveSilenceChange} />
            </div>
          </div>
          {!!playbackEnabled && !!voices.length && (
            <Fragment>
              <Divider />
              <div className="flex flex-col gap-3.5">
                <div className="font-bold">{t('earTrainingTools')}</div>
                <MeiStudioVoiceTools
                  voices={voices}
                  hiddenVoices={hiddenVoices}
                  voiceVolumes={voiceVolumes}
                  highlightColor={highlightColor}
                  onHiddenVoicesChange={onHiddenVoicesChange}
                  onVoiceVolumesChange={onVoiceVolumesChange}
                  onHighlightColorChange={onHighlightColorChange}
                />
              </div>
            </Fragment>
          )}
        </div>
      )}
    </div>
  );
}

export default MeiStudioPracticeControls;
