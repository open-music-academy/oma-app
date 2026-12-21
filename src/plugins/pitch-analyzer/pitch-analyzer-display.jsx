import React, { useState } from 'react';
import PcSetView from './pc-set-view.jsx';
import AnalysisLog from './analysis-log.jsx';
import InputSection from './input-section.jsx';
import { useTranslation } from 'react-i18next';
import abcPcsetAdapter from './adapter-abc-pcset.js';
import MusicXmlAnalyzer from './musicxml-analyzer.jsx';
import { TASK_MODE, TASK_AUDIO_TYPE } from './constants.js';
import Markdown from '../../components/markdown.jsx';
import AbcPlayer from '../../components/abc-player.jsx';
import AbcNotation from '../../components/abc-notation.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.js';
import CopyrightNotice from '../../components/copyright-notice.jsx';
import { upgradeContent } from './content-updater.js';
import { useService } from '../../components/container-context.js';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

export default function PitchAnalyzerDisplay({ content }) {
  const { t, i18n } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const clientConfig = useService(ClientConfig);
  const upgradedContent = upgradeContent(content);
  const [abcNotes, setAbcNotes] = useState([]);
  const [lastRenderResult, setLastRenderResult] = useState(null);
  const [taskRenderResult, setTaskRenderResult] = useState(null);
  const pcSetData = abcPcsetAdapter(abcNotes);

  const {
    taskMode = TASK_MODE.none,
    taskWidth = 100,
    taskDescription = '',
    taskAbcCode = '',
    taskImage = { sourceUrl: '', copyrightNotice: '' },
    taskAudioType = TASK_AUDIO_TYPE.none,
    taskAudioSourceUrl = '',
    chordMap = null,
    parsedScore = null,
    width
  } = upgradedContent;

  const getFullAbcCode = () => {
    if (abcNotes.length === 0) {
      return '';
    }
    return `X:1\nL:1/1\nK:C\n${abcNotes.join('')}`;
  };

  const chordMatch = chordMap && pcSetData?.rahnPrimeForm ? chordMap[pcSetData.rahnPrimeForm] : null;
  const chordLang = i18n.language?.startsWith('de') ? 'de' : 'en';
  const chordLabelRaw = chordMatch?.[chordLang] ?? chordMatch?.en;
  const chordValueRaw = chordMatch?.value;
  const chordLabelText = Array.isArray(chordLabelRaw) ? chordLabelRaw.join(', ') : chordLabelRaw || null;
  const chordValueText = Array.isArray(chordValueRaw) ? chordValueRaw.join(', ') : chordValueRaw || null;

  const hasTaskContent = taskMode !== TASK_MODE.none || !!taskDescription;
  const hasDescriptionOrAudio =
    !!taskDescription
    || (taskAudioType === TASK_AUDIO_TYPE.abcPlayer && taskMode === TASK_MODE.abcCode)
    || (taskAudioType === TASK_AUDIO_TYPE.urlAudio && !!taskAudioSourceUrl);

  return (
    <div className="EP_Educandu_PitchAnalyzer_Display">
      <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
        <div className="EP_Educandu_PitchAnalyzer_Display-content flex flex-col gap-4">
          {!!hasTaskContent && (
            <div
              className={`EP_Educandu_PitchAnalyzer_Display-taskSection flex flex-col gap-3 mx-auto my-0 ${contentWidthClassName(taskWidth)}`}
            >
              {taskMode === TASK_MODE.abcCode && !!taskAbcCode && (
                <div className="EP_Educandu_PitchAnalyzer_Display-taskNotation overflow-x-auto">
                  <AbcNotation abcCode={taskAbcCode} onRender={setTaskRenderResult} />
                </div>
              )}
              {taskMode === TASK_MODE.image && !!taskImage.sourceUrl && (
                <div className="EP_Educandu_PitchAnalyzer_Display-taskImage">
                  <img
                    src={getAccessibleUrl({ url: taskImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
                    alt=""
                  />
                  {!!taskImage.copyrightNotice && <CopyrightNotice value={taskImage.copyrightNotice} />}
                </div>
              )}
              {!!hasDescriptionOrAudio && (
                <div className="EP_Educandu_PitchAnalyzer_Display-taskDescriptionContainer flex flex-col overflow-hidden rounded-[0_4px_4px_0] border-l-[3px] border-l-[#d9d9d9] bg-[#f6f8fa]">
                  {taskAudioType === TASK_AUDIO_TYPE.abcPlayer && taskMode === TASK_MODE.abcCode && (
                    <div className="EP_Educandu_PitchAnalyzer_Display-taskAudioPlayer border-b border-b-[#d9d9d9]">
                      <AbcPlayer renderResult={taskRenderResult} />
                    </div>
                  )}
                  {taskAudioType === TASK_AUDIO_TYPE.urlAudio && !!taskAudioSourceUrl && (
                    <div className="EP_Educandu_PitchAnalyzer_Display-taskAudioPlayer border-b border-b-[#d9d9d9]">
                      <MediaPlayer
                        sourceUrl={getAccessibleUrl({ url: taskAudioSourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
                        screenMode={MEDIA_SCREEN_MODE.none}
                        allowDownload={isInternalSourceType({
                          url: taskAudioSourceUrl,
                          cdnRootUrl: clientConfig.cdnRootUrl
                        })}
                        allowLoop
                        allowPlaybackRate
                      />
                    </div>
                  )}
                  {!!taskDescription && (
                    <div className="EP_Educandu_PitchAnalyzer_Display-taskDescription px-4 py-3">
                      <Markdown>{taskDescription}</Markdown>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="EP_Educandu_PitchAnalyzer_Display-previewSection flex-1">
            <div className="EP_Educandu_PitchAnalyzer_Display-previewContainer relative min-h-[100px] rounded-[4px] border border-[#d9d9d9] bg-[#fafafa] p-4">
              <div className="EP_Educandu_PitchAnalyzer_Display-preview overflow-x-auto">
                <AbcNotation abcCode={getFullAbcCode()} onRender={setLastRenderResult} />
              </div>
              <div className="EP_Educandu_PitchAnalyzer_Display-previewLabel absolute top-2 right-2 text-[11px] text-[#999] uppercase">
                {t('preview')}
              </div>
            </div>
          </div>

          <InputSection abcNotes={abcNotes} onNotesChange={setAbcNotes} />

          {!!parsedScore && <MusicXmlAnalyzer parsedScore={parsedScore} onNotesChange={setAbcNotes} />}

          <div className="AbcNotation-player">
            <AbcPlayer renderResult={lastRenderResult} />
          </div>

          <PcSetView data={pcSetData} defaultOpen={false} />

          {!!chordMatch && (
            <div className="EP_Educandu_PitchAnalyzer_Display-chordMatch flex items-center gap-2 rounded-[4px] border border-[#b7eb8f] bg-[#f0f9eb] px-[14px] py-2 text-[14px]">
              <span className="EP_Educandu_PitchAnalyzer_Display-chordMatchLabel shrink-0 font-semibold text-[#52c41a]">
                {t('chordMatchLabel')}:
              </span>
              {!!chordLabelText && (
                <span className="EP_Educandu_PitchAnalyzer_Display-chordMatchValue text-[#262626] [word-break:break-word]">
                  {chordLabelText}
                </span>
              )}
              {!!chordValueText && (
                <span className="EP_Educandu_PitchAnalyzer_Display-chordMatchValue EP_Educandu_PitchAnalyzer_Display-chordMatchValue--secondary text-[#8c8c8c] [word-break:break-word]">
                  {chordValueText}
                </span>
              )}
            </div>
          )}

          <AnalysisLog
            pcSetData={pcSetData}
            abcNotes={abcNotes}
            onSelect={setAbcNotes}
            chordLabel={chordLabelText}
            chordValue={chordValueText}
          />
        </div>
      </div>
    </div>
  );
}

PitchAnalyzerDisplay.propTypes = {
  ...sectionDisplayProps
};
