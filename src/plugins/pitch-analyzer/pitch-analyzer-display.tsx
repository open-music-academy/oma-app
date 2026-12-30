import React, { useState } from 'react';
import PcSetView from './pc-set-view.tsx';
import AnalysisLog from './analysis-log.tsx';
import InputSection from './input-section.tsx';
import { useTranslation } from 'react-i18next';
import abcPcsetAdapter from './adapter-abc-pcset.ts';
import MusicXmlAnalyzer from './musicxml-analyzer.tsx';
import { TASK_MODE, TASK_AUDIO_TYPE } from './constants.ts';
import Markdown from '../../components/markdown.tsx';
import AbcPlayer from '../../components/abc-player.tsx';
import AbcNotation from '../../components/abc-notation.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import { upgradeContent } from './content-updater.ts';
import { useService } from '../../components/container-context.ts';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { PitchAnalyzerContent } from './pitch-analyzer-info.tsx';
import type { TuneObjectArray } from 'abcjs';

export default function PitchAnalyzerDisplay({ content }: SectionDisplayProps<PitchAnalyzerContent>) {
  const { t, i18n } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const clientConfig = useService(ClientConfig);
  const upgradedContent = upgradeContent(content);
  const [abcNotes, setAbcNotes] = useState<string[]>([]);
  const [lastRenderResult, setLastRenderResult] = useState<TuneObjectArray | null>(null);
  const [taskRenderResult, setTaskRenderResult] = useState<TuneObjectArray | null>(null);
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
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
        <div className="flex flex-col gap-4">
          {!!hasTaskContent && (
            <div className={`flex flex-col gap-3 mx-auto my-0 ${contentWidthClassName(taskWidth)}`}>
              {taskMode === TASK_MODE.abcCode && !!taskAbcCode && (
                <div className="overflow-x-auto">
                  <AbcNotation abcCode={taskAbcCode} onRender={setTaskRenderResult} />
                </div>
              )}
              {taskMode === TASK_MODE.image && !!taskImage.sourceUrl && (
                <div>
                  <img
                    className="h-auto max-w-full"
                    src={getAccessibleUrl({ url: taskImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
                    alt=""
                  />
                  {!!taskImage.copyrightNotice && <CopyrightNotice value={taskImage.copyrightNotice} />}
                </div>
              )}
              {!!hasDescriptionOrAudio && (
                <div className="flex flex-col overflow-hidden rounded-[0_4px_4px_0] border-l-[3px] border-l-[#d9d9d9] bg-[#f6f8fa]">
                  {taskAudioType === TASK_AUDIO_TYPE.abcPlayer && taskMode === TASK_MODE.abcCode && (
                    <div className="border-b border-b-[#d9d9d9]">
                      <AbcPlayer renderResult={taskRenderResult} />
                    </div>
                  )}
                  {taskAudioType === TASK_AUDIO_TYPE.urlAudio && !!taskAudioSourceUrl && (
                    <div className="border-b border-b-[#d9d9d9]">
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
                    <div className="px-4 py-3">
                      <Markdown>{taskDescription}</Markdown>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex-1">
            <div className="relative min-h-[100px] rounded-[4px] border border-[#d9d9d9] bg-[#fafafa] p-4">
              <div className="overflow-x-auto">
                <AbcNotation abcCode={getFullAbcCode()} onRender={setLastRenderResult} />
              </div>
              <div className="absolute top-2 right-2 text-[11px] text-[#999] uppercase">{t('preview')}</div>
            </div>
          </div>

          <InputSection abcNotes={abcNotes} onNotesChange={setAbcNotes} />

          {!!parsedScore && <MusicXmlAnalyzer parsedScore={parsedScore} onNotesChange={setAbcNotes} />}

          <div className="mt-[15px]">
            <AbcPlayer renderResult={lastRenderResult} />
          </div>

          <PcSetView data={pcSetData} defaultOpen={false} />

          {!!chordMatch && (
            <div className="flex items-center gap-2 rounded-[4px] border border-[#b7eb8f] bg-[#f0f9eb] px-[14px] py-2 text-[14px]">
              <span className="shrink-0 font-semibold text-[#52c41a]">{t('chordMatchLabel')}:</span>
              {!!chordLabelText && <span className="text-[#262626] [word-break:break-word]">{chordLabelText}</span>}
              {!!chordValueText && <span className="text-[#8c8c8c] [word-break:break-word]">{chordValueText}</span>}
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
