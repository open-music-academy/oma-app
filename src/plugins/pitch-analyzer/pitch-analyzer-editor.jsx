import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { UploadTrayIcon } from '../../components/icons/icons.tsx';
import Info from '../../components/info.jsx';
import { upgradeContent } from './content-updater.js';
import { TASK_MODE, TASK_AUDIO_TYPE } from './constants.js';
import { parseMusicXmlAbcScore } from './musicxml-score-parser.js';
import AbcInput from '../../components/abc-input.jsx';
import UrlInput from '../../components/url-input.jsx';
import { Form } from 'antd';
import { Text } from '../../components/typography.tsx';
import { Radio } from '../../components/radio.tsx';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button.tsx';
import { ensureIsExcluded } from '../../utils/array-utils.js';
import MarkdownInput from '../../components/markdown-input.jsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.jsx';
import { FORM_ITEM_LAYOUT, FORM_ITEM_LAYOUT_VERTICAL, SOURCE_TYPE } from '../../domain/constants.js';
const FormItem = Form.Item;
const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function PitchAnalyzerEditor({ content, onContentChanged }) {
  const { t } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const chordMapFileRef = useRef(null);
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

  const updateContent = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleTaskModeChange = event => {
    const newTaskMode = event.target.value;
    if (newTaskMode !== TASK_MODE.abcCode) {
      updateContent({ taskMode: newTaskMode, parsedScore: null });
    } else {
      updateContent({ taskMode: newTaskMode });
    }
  };

  const handleTaskWidthChange = value => {
    updateContent({ taskWidth: value });
  };

  const handleTaskAbcCodeChange = event => {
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

  const handleTaskImageSourceUrlChange = value => {
    updateContent({ taskImage: { ...taskImage, sourceUrl: value } });
  };

  const handleTaskImageCopyrightNoticeChange = value => {
    updateContent({ taskImage: { ...taskImage, copyrightNotice: value } });
  };

  const handleTaskDescriptionChange = event => {
    updateContent({ taskDescription: event.target.value });
  };

  const handleTaskAudioTypeChange = event => {
    updateContent({ taskAudioType: event.target.value });
  };

  const handleTaskAudioSourceUrlChange = value => {
    updateContent({ taskAudioSourceUrl: value });
  };

  const handleWidthChange = value => {
    updateContent({ width: value });
  };

  const handleChordMapUploadClick = () => {
    chordMapFileRef.current?.click();
  };

  const handleChordMapFile = async event => {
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
    <div className="EP_Educandu_PitchAnalyzer_Editor">
      <Form labelAlign="left">
        <FormItem label={t('taskMode')} {...FORM_ITEM_LAYOUT}>
          <RadioGroup value={taskMode} onChange={handleTaskModeChange}>
            <RadioButton value={TASK_MODE.none}>{t('taskModeNone')}</RadioButton>
            <RadioButton value={TASK_MODE.abcCode}>{t('taskModeAbcCode')}</RadioButton>
            <RadioButton value={TASK_MODE.image}>{t('taskModeImage')}</RadioButton>
          </RadioGroup>
        </FormItem>

        {taskMode !== TASK_MODE.none && (
          <FormItem label={t('common:width')} {...FORM_ITEM_LAYOUT}>
            <ObjectWidthSlider value={taskWidth} onChange={handleTaskWidthChange} />
          </FormItem>
        )}

        {taskMode === TASK_MODE.abcCode && (
          <FormItem label={t('taskAbcCode')} {...FORM_ITEM_LAYOUT_VERTICAL}>
            <AbcInput debounced value={taskAbcCode} onChange={handleTaskAbcCodeChange} />
          </FormItem>
        )}

        {taskMode === TASK_MODE.image && (
          <FormItem label={t('common:url')} {...FORM_ITEM_LAYOUT}>
            <UrlInput
              value={taskImage.sourceUrl}
              onChange={handleTaskImageSourceUrlChange}
              allowedSourceTypes={ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube)}
            />
          </FormItem>
        )}

        {taskMode === TASK_MODE.image && (
          <FormItem label={t('common:copyrightNotice')} {...FORM_ITEM_LAYOUT}>
            <CopyrightNoticeEditor
              debounced
              value={taskImage.copyrightNotice}
              sourceUrl={taskImage.sourceUrl}
              onChange={handleTaskImageCopyrightNoticeChange}
            />
          </FormItem>
        )}

        {taskMode !== TASK_MODE.none && (
          <FormItem label={t('taskAudioType')} {...FORM_ITEM_LAYOUT}>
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
          <FormItem label={t('taskAudioSourceUrl')} {...FORM_ITEM_LAYOUT}>
            <UrlInput value={taskAudioSourceUrl} onChange={handleTaskAudioSourceUrlChange} />
          </FormItem>
        )}

        <FormItem label={t('chordMapLabel')} {...FORM_ITEM_LAYOUT}>
          <div className="inline-flex gap-2 flex-wrap items-center">
            <Button variant="outline" onClick={handleChordMapUploadClick}>
              <UploadTrayIcon aria-label="upload" />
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
          <input
            ref={chordMapFileRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={handleChordMapFile}
          />
        </FormItem>

        <FormItem label={t('taskDescription')} {...FORM_ITEM_LAYOUT}>
          <MarkdownInput value={taskDescription} onChange={handleTaskDescriptionChange} renderAnchors />
        </FormItem>

        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} {...FORM_ITEM_LAYOUT}>
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

PitchAnalyzerEditor.propTypes = {
  ...sectionEditorProps
};
