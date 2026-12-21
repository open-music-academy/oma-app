import { Switch } from '../../components/switch.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Divider } from '../../components/divider.tsx';
import PropTypes from 'prop-types';
import Info from '../../components/info.jsx';
import { SettingsIcon } from '../../components/icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useState } from 'react';
import StepSlider from '../../components/step-slider.jsx';
import MeiStudioVoiceTools from './mei-studio-voice-tools.jsx';
import { usePercentageFormat } from '../../components/locale-context.jsx';
import { MAX_TEMPO_VALUE, MIN_TEMPO_VALUE } from './constants.js';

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
}) {
  const { t } = useTranslation('musikisum/educandu-plugin-mei-studio');
  const percentageFormatter = usePercentageFormat();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="EP_Musikisum_MeiStudio_PracticeControls mt-content">
      <Button variant="ghost" size="sm" onClick={() => setIsOpen(previousValue => !previousValue)}>
        <SettingsIcon aria-label="setting" />
        {t('practiceControls')}
      </Button>
      {!!isOpen && (
        <div className="EP_Musikisum_MeiStudio_PracticeControls-panel mt-1 flex max-w-full flex-col gap-6 rounded-md px-7 py-6 [border:1px_solid_var(--oma-border)]">
          <div className="EP_Musikisum_MeiStudio_PracticeControls-hint text-[12px] italic opacity-[0.65]">
            {t('practiceControlsRerenderHint')}
          </div>
          <div className="EP_Musikisum_MeiStudio_PracticeControls-group flex flex-col gap-3.5">
            <div className="EP_Musikisum_MeiStudio_PracticeControls-groupTitle font-bold">{t('playbackSettings')}</div>
            <div className="EP_Musikisum_MeiStudio_PracticeControls-row">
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
            <div className="EP_Musikisum_MeiStudio_PracticeControls-row EP_Musikisum_MeiStudio_PracticeControls-row--inline">
              <Info tooltip={t('removeSilenceInfo')} iconAfterContent>
                {t('removeSilence')}
              </Info>
              <Switch checked={removeSilence} onChange={onRemoveSilenceChange} />
            </div>
          </div>
          {!!playbackEnabled && !!voices.length && (
            <Fragment>
              <Divider />
              <div className="EP_Musikisum_MeiStudio_PracticeControls-group flex flex-col gap-3.5">
                <div className="EP_Musikisum_MeiStudio_PracticeControls-groupTitle font-bold">
                  {t('earTrainingTools')}
                </div>
                <MeiStudioVoiceTools
                  classNamePrefix="EP_Musikisum_MeiStudio_PracticeControls"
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

MeiStudioPracticeControls.propTypes = {
  voices: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string
    })
  ).isRequired,
  playbackEnabled: PropTypes.bool.isRequired,
  tempo: PropTypes.number.isRequired,
  removeSilence: PropTypes.bool.isRequired,
  voiceVolumes: PropTypes.objectOf(PropTypes.number).isRequired,
  highlightColor: PropTypes.string.isRequired,
  hiddenVoices: PropTypes.arrayOf(PropTypes.string).isRequired,
  onTempoChange: PropTypes.func.isRequired,
  onTempoChangeComplete: PropTypes.func.isRequired,
  onRemoveSilenceChange: PropTypes.func.isRequired,
  onVoiceVolumesChange: PropTypes.func.isRequired,
  onHighlightColorChange: PropTypes.func.isRequired,
  onHiddenVoicesChange: PropTypes.func.isRequired
};

export default MeiStudioPracticeControls;
