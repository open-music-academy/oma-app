import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { IconUpload } from '../../components/icons/icons.tsx';
import Info from '../../components/info.tsx';
import { upgradeContent } from './content-updater.ts';
import { TASK_MODE, TASK_AUDIO_TYPE } from './constants.ts';
import { parseMusicXmlAbcScore } from './musicxml-score-parser.ts';
import AbcInput from '../../components/abc-input.tsx';
import UrlInput from '../../components/url-input.tsx';
import { Text } from '../../components/typography.tsx';
import { Radio } from '../../components/radio.tsx';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button.tsx';
import { ensureIsExcluded } from '../../utils/array-utils.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { PitchAnalyzerContent } from './pitch-analyzer-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { ChangeEvent } from 'react';

type TaskMode = NonNullable<PitchAnalyzerContent['taskMode']>;
type TaskAudioType = NonNullable<PitchAnalyzerContent['taskAudioType']>;

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function PitchAnalyzerEditor({ content, onContentChanged }: SectionEditorProps<PitchAnalyzerContent>) {
  const { t } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const chordMapFileRef = useRef<HTMLInputElement>(null);
  const {
    taskMode = TASK_MODE.none,
    taskWidth = 100,
    taskDescription = '',
    taskAbcCode = '',
    taskImage = { sourceUrl: '', copyrightNotice: '' },
    taskAudioType = TASK_AUDIO_TYPE.none,
    taskAudioSourceUrl = '',
    chordMap = null,
    width
  } = content;

  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  useEffect(() => {
    const migrated = upgradeContent(content);
    if (migrated !== content) {
      onContentChanged(migrated);
    }
  }, []);

  const updateContent = (newContentValues: Partial<PitchAnalyzerContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleTaskModeChange = (event: RadioChangeEvent<TaskMode>) => {
    const newTaskMode = event.target.value;
    if (newTaskMode !== TASK_MODE.abcCode) {
      updateContent({ taskMode: newTaskMode, parsedScore: null });
    } else {
      updateContent({ taskMode: newTaskMode });
    }
  };

  const handleTaskWidthChange = (value: number) => {
    updateContent({ taskWidth: value });
  };

  const handleTaskAbcCodeChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newAbcCode = event.target.value;
    const isNewImport = newAbcCode.includes('I:linebreak') && !taskAbcCode.includes('I:linebreak');
    if (isNewImport) {
      const cleanedAbcCode = newAbcCode
        .split('\n')
        .filter(line => !line.trimStart().startsWith('%%'))
        .join('\n')
        .replace(/\[[A-Z]:[^\]]*\]/g, '')
        .replace(/"[^"]*"/g, '')
        .replace(/![^!]*!/g, '')
        .replace(/\+[^+]*\+/g, '')
        .replace(/\{[^}]*\}/g, '');
      updateContent({ taskAbcCode: cleanedAbcCode, parsedScore: parseMusicXmlAbcScore(cleanedAbcCode) });
    } else {
      updateContent({ taskAbcCode: newAbcCode, parsedScore: newAbcCode ? parseMusicXmlAbcScore(newAbcCode) : null });
    }
  };

  const handleTaskImageSourceUrlChange = (value: string) => {
    updateContent({ taskImage: { ...taskImage, sourceUrl: value } });
  };

  const handleTaskImageCopyrightNoticeChange = (value: string) => {
    updateContent({ taskImage: { ...taskImage, copyrightNotice: value } });
  };

  const handleTaskDescriptionChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ taskDescription: event.target.value });
  };

  const handleTaskAudioTypeChange = (event: RadioChangeEvent<TaskAudioType>) => {
    updateContent({ taskAudioType: event.target.value });
  };

  const handleTaskAudioSourceUrlChange = (value: string) => {
    updateContent({ taskAudioSourceUrl: value });
  };

  const handleWidthChange = (value: number) => {
    updateContent({ width: value });
  };

  const handleChordMapUploadClick = () => {
    chordMapFileRef.current?.click();
  };

  const handleChordMapFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const { target } = event;
    const file = target.files?.[0];
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        updateContent({ chordMap: parsed });
      }
    } catch {
      toast.error(t('importErrorMessage'));
    }
    target.value = '';
  };

  const handleChordMapClear = () => {
    updateContent({ chordMap: null });
  };

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('taskMode')} columns="editor">
          <RadioGroup value={taskMode} onChange={handleTaskModeChange}>
            <RadioButton value={TASK_MODE.none}>{t('taskModeNone')}</RadioButton>
            <RadioButton value={TASK_MODE.abcCode}>{t('taskModeAbcCode')}</RadioButton>
            <RadioButton value={TASK_MODE.image}>{t('taskModeImage')}</RadioButton>
          </RadioGroup>
        </FormItem>

        {taskMode !== TASK_MODE.none && (
          <FormItem label={t('common:width')} columns="editor">
            <ObjectWidthSlider value={taskWidth} onChange={handleTaskWidthChange} />
          </FormItem>
        )}

        {taskMode === TASK_MODE.abcCode && (
          <FormItem label={t('taskAbcCode')} columns="full">
            <AbcInput debounced value={taskAbcCode} onChange={handleTaskAbcCodeChange} />
          </FormItem>
        )}

        {taskMode === TASK_MODE.image && (
          <FormItem label={t('common:url')} columns="editor">
            <UrlInput
              value={taskImage.sourceUrl}
              onChange={handleTaskImageSourceUrlChange}
              allowedSourceTypes={ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube)}
            />
          </FormItem>
        )}

        {taskMode === TASK_MODE.image && (
          <FormItem label={t('common:copyrightNotice')} columns="editor">
            <CopyrightNoticeEditor
              debounced
              value={taskImage.copyrightNotice}
              sourceUrl={taskImage.sourceUrl}
              onChange={handleTaskImageCopyrightNoticeChange}
            />
          </FormItem>
        )}

        {taskMode !== TASK_MODE.none && (
          <FormItem label={t('taskAudioType')} columns="editor">
            <RadioGroup value={taskAudioType} onChange={handleTaskAudioTypeChange}>
              <RadioButton value={TASK_AUDIO_TYPE.none}>{t('taskAudioTypeNone')}</RadioButton>
              {taskMode === TASK_MODE.abcCode && (
                <RadioButton value={TASK_AUDIO_TYPE.abcPlayer}>{t('taskAudioTypeAbcPlayer')}</RadioButton>
              )}
              <RadioButton value={TASK_AUDIO_TYPE.urlAudio}>{t('taskAudioTypeUrlAudio')}</RadioButton>
            </RadioGroup>
          </FormItem>
        )}

        {taskMode !== TASK_MODE.none && taskAudioType === TASK_AUDIO_TYPE.urlAudio && (
          <FormItem label={t('taskAudioSourceUrl')} columns="editor">
            <UrlInput value={taskAudioSourceUrl} onChange={handleTaskAudioSourceUrlChange} />
          </FormItem>
        )}

        <FormItem label={t('chordMapLabel')} columns="editor">
          <div className="inline-flex gap-2 flex-wrap items-center">
            <Button variant="outline" onClick={handleChordMapUploadClick}>
              <IconUpload />
              {t('chordMapUploadLabel')}
            </Button>
            {!!chordMap && (
              <Text type="secondary">{t('chordMapEntriesCount', { count: Object.keys(chordMap).length })}</Text>
            )}
            {!!chordMap && (
              <Button variant="destructive" size="sm" onClick={handleChordMapClear}>
                {t('chordMapClearLabel')}
              </Button>
            )}
          </div>
          <input ref={chordMapFileRef} type="file" accept=".json" className="hidden" onChange={handleChordMapFile} />
        </FormItem>

        <FormItem label={t('taskDescription')} columns="editor">
          <MarkdownInput value={taskDescription} onChange={handleTaskDescriptionChange} renderAnchors />
        </FormItem>

        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}
