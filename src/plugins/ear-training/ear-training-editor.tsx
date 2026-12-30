import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../../components/icons/icons.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Divider } from '../../components/divider.tsx';
import EarTrainingInfo from './ear-training-info.tsx';
import AbcInput from '../../components/abc-input.tsx';
import UrlInput from '../../components/url-input.tsx';
import ItemPanel from '../../components/item-panel.tsx';
import React, { Fragment, useId, useRef } from 'react';
import MarkdownInput from '../../components/markdown-input.tsx';
import { useService } from '../../components/container-context.js';
import { SOUND_MODE, TESTS_ORDER, TEST_MODE } from './constants.ts';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import MediaVolumeSlider from '../../components/media-player/media-volume-slider.tsx';
import MediaRangeSelector from '../../components/media-player/media-range-selector.tsx';
import MediaRangeReadonlyInput from '../../components/media-player/media-range-readonly-input.tsx';
import { swapItemsAt, removeItemAt, ensureIsExcluded, moveItem } from '../../utils/array-utils.ts';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import { Form, FormItem } from '../../components/form.tsx';
import { inputAndButtonClassName } from '../../components/utility-classes.ts';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { EarTrainingContent } from './ear-training-info.tsx';
import type { ChangeEvent } from 'react';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { DragAndDropItem, DragAndDropItemState } from '../../components/drag-and-drop-container.tsx';

type EarTrainingTest = EarTrainingContent['tests'][number];

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

function EarTrainingEditor({ content, onContentChanged }: SectionEditorProps<EarTrainingContent>) {
  const droppableIdRef = useRef(useId());
  const { t } = useTranslation('earTraining');
  const earTrainingInfo = useService(EarTrainingInfo) as EarTrainingInfo;

  const { tests } = content;

  const changeContent = (newContentValues: Partial<EarTrainingContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleTitleChanged = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    changeContent({ title: value });
  };

  const handleWidthChanged = (newValue: number) => {
    changeContent({ width: newValue });
  };

  const handleQuestionAbcCodeChanged = (event: ChangeEvent<HTMLTextAreaElement>, index: number) => {
    const { value } = event.target;
    const newTests = tests.map((test, i) => (i === index ? { ...test, questionAbcCode: value } : test));
    changeContent({ tests: newTests });
  };

  const handleAnswerAbcCodeChanged = (event: ChangeEvent<HTMLTextAreaElement>, index: number) => {
    const { value } = event.target;
    const newTests = tests.map((test, i) => (i === index ? { ...test, answerAbcCode: value } : test));
    changeContent({ tests: newTests });
  };

  const handleDeleteTest = (index: number) => {
    const newTests = removeItemAt(tests, index);
    changeContent({ tests: newTests });
  };

  const handleAddButtonClick = () => {
    const newTests = cloneDeep(tests);
    newTests.push(earTrainingInfo.getDefaultTest());
    changeContent({ tests: newTests });
  };

  const handleMoveTestUp = (index: number) => {
    const newTests = swapItemsAt(tests, index, index - 1);
    changeContent({ tests: newTests });
  };

  const handleMoveTestDown = (index: number) => {
    const newTests = swapItemsAt(tests, index, index + 1);
    changeContent({ tests: newTests });
  };

  const handleMoveTest = (fromIndex: number, toIndex: number) => {
    changeContent({ tests: moveItem(tests, fromIndex, toIndex) });
  };

  const handleTestsOrderChange = (event: RadioChangeEvent<EarTrainingContent['testsOrder']>) => {
    changeContent({ testsOrder: event.target.value });
  };

  const handleTestModeChange = (event: RadioChangeEvent<EarTrainingTest['testMode']>, index: number) => {
    const { value } = event.target;

    const oldTest = tests[index];
    const newTest: EarTrainingTest = {
      ...earTrainingInfo.getDefaultTest(),
      key: oldTest.key,
      testMode: value,
      soundMode: oldTest.soundMode,
      sourceSound: cloneDeep(oldTest.sourceSound),
      abcMidiSound: cloneDeep(oldTest.abcMidiSound)
    };

    if (newTest.testMode !== TEST_MODE.abcCode && newTest.soundMode === SOUND_MODE.abcMidi) {
      newTest.soundMode = SOUND_MODE.source;
      newTest.sourceSound = earTrainingInfo.getDefaultSourceSound();
      newTest.abcMidiSound = earTrainingInfo.getDefaultAbcMidiSound();
    }

    const newTests = cloneDeep(tests);
    newTests[index] = newTest;
    changeContent({ tests: newTests });
  };

  const handleSoundModeChange = (event: RadioChangeEvent<EarTrainingTest['soundMode']>, index: number) => {
    const { value } = event.target;

    const oldTest = tests[index];
    const newTest: EarTrainingTest = cloneDeep(oldTest);

    switch (value) {
      case SOUND_MODE.abcMidi:
        newTest.soundMode = SOUND_MODE.abcMidi;
        newTest.sourceSound = earTrainingInfo.getDefaultSourceSound();
        newTest.abcMidiSound = {
          ...earTrainingInfo.getDefaultAbcMidiSound(),
          initialVolume: oldTest.sourceSound.initialVolume
        };
        break;
      case SOUND_MODE.source:
        newTest.soundMode = SOUND_MODE.source;
        newTest.sourceSound = {
          ...earTrainingInfo.getDefaultSourceSound(),
          initialVolume: oldTest.abcMidiSound.initialVolume
        };
        newTest.abcMidiSound = earTrainingInfo.getDefaultAbcMidiSound();
        break;
      default:
        throw new Error(`Invalid sound mode '${value}'`);
    }

    const newTests = cloneDeep(tests);
    newTests[index] = newTest;
    changeContent({ tests: newTests });
  };

  const handleQuestionImageSourceUrlChange = (value: string, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].questionImage.sourceUrl = value;
    changeContent({ tests: newTests });
  };

  const handleQuestionImageCopyrightNoticeChange = (value: string, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].questionImage.copyrightNotice = value;
    changeContent({ tests: newTests });
  };

  const handleAnswerImageSourceUrlChange = (value: string, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].answerImage.sourceUrl = value;
    changeContent({ tests: newTests });
  };

  const handleAnswerImageCopyrightNoticeChange = (value: string, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].answerImage.copyrightNotice = value;
    changeContent({ tests: newTests });
  };

  const handleSourceSoundSourceUrlChange = (value: string, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].sourceSound.sourceUrl = value;
    changeContent({ tests: newTests });
  };

  const handleSourceSoundPlaybackRangeChange = (value: number[], index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].sourceSound.playbackRange = value;
    changeContent({ tests: newTests });
  };

  const handleSourceSoundCopyrightNoticeChange = (value: string, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].sourceSound.copyrightNotice = value;
    changeContent({ tests: newTests });
  };

  const handleSourceSoundInitialVolumeChange = (value: number, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].sourceSound.initialVolume = value;
    changeContent({ tests: newTests });
  };

  const handleAbcMidiSoundInitialVolumeChange = (value: number, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].abcMidiSound.initialVolume = value;
    changeContent({ tests: newTests });
  };

  const renderCopyrightNoticeInput = (
    index: number,
    value: string,
    sourceUrl: string,
    handleValueChange: (value: string, index: number) => void
  ) => {
    return (
      <FormItem label={t('common:copyrightNotice')} columns="editor">
        <CopyrightNoticeEditor
          debounced
          value={value}
          sourceUrl={sourceUrl}
          onChange={newValue => handleValueChange(newValue, index)}
        />
      </FormItem>
    );
  };

  const renderTestItemPanel = ({
    test,
    index,
    dragHandleProps,
    isDragged,
    isOtherDragged
  }: { test: EarTrainingTest; index: number } & DragAndDropItemState) => {
    return (
      <ItemPanel
        index={index}
        key={test.key}
        itemsCount={tests.length}
        isDragged={isDragged}
        isOtherDragged={isOtherDragged}
        dragHandleProps={dragHandleProps}
        header={t('testNumber', { number: index + 1 })}
        onMoveUp={handleMoveTestUp}
        onMoveDown={handleMoveTestDown}
        onDelete={handleDeleteTest}
      >
        <FormItem label={t('testMode')} columns="editor">
          <RadioGroup
            value={test.testMode}
            onChange={(event: RadioChangeEvent<EarTrainingTest['testMode']>) => handleTestModeChange(event, index)}
          >
            <RadioButton value={TEST_MODE.image}>{t('testModeImage')}</RadioButton>
            <RadioButton value={TEST_MODE.abcCode}>{t('testModeAbcCode')}</RadioButton>
          </RadioGroup>
        </FormItem>

        {test.testMode === TEST_MODE.image && (
          <Fragment>
            <Divider plain>{t('testQuestion')}</Divider>
            <FormItem label={t('common:url')} columns="editor">
              <UrlInput
                value={test.questionImage.sourceUrl}
                onChange={value => handleQuestionImageSourceUrlChange(value, index)}
                allowedSourceTypes={ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube)}
              />
            </FormItem>
            {renderCopyrightNoticeInput(
              index,
              test.questionImage.copyrightNotice,
              test.questionImage.sourceUrl,
              handleQuestionImageCopyrightNoticeChange
            )}

            <Divider plain>{t('testAnswer')}</Divider>
            <FormItem label={t('common:url')} columns="editor">
              <UrlInput
                value={test.answerImage.sourceUrl}
                onChange={value => handleAnswerImageSourceUrlChange(value, index)}
                allowedSourceTypes={ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube)}
              />
            </FormItem>
            {renderCopyrightNoticeInput(
              index,
              test.answerImage.copyrightNotice,
              test.answerImage.sourceUrl,
              handleAnswerImageCopyrightNoticeChange
            )}
          </Fragment>
        )}

        {test.testMode === TEST_MODE.abcCode && (
          <Fragment>
            <Divider plain>{t('testQuestion')}</Divider>
            <FormItem label={t('abcCode')} columns="full">
              <AbcInput
                debounced
                value={test.questionAbcCode}
                onChange={event => handleQuestionAbcCodeChanged(event, index)}
              />
            </FormItem>
            <Divider plain>{t('testAnswer')}</Divider>
            <FormItem label={t('abcCode')} columns="full">
              <AbcInput
                debounced
                value={test.answerAbcCode}
                onChange={event => handleAnswerAbcCodeChanged(event, index)}
              />
            </FormItem>
          </Fragment>
        )}

        <Divider plain>{t('audio')}</Divider>

        <FormItem label={t('soundMode')} columns="editor">
          <RadioGroup
            value={test.soundMode}
            onChange={(event: RadioChangeEvent<EarTrainingTest['soundMode']>) => handleSoundModeChange(event, index)}
          >
            <RadioButton value={SOUND_MODE.source}>{t('soundModeSource')}</RadioButton>
            <RadioButton value={SOUND_MODE.abcMidi} disabled={test.testMode !== TEST_MODE.abcCode}>
              {t('soundModeAbcMidi')}
            </RadioButton>
          </RadioGroup>
        </FormItem>

        {test.soundMode === SOUND_MODE.source && (
          <Fragment>
            <FormItem label={t('common:url')} columns="editor">
              <UrlInput
                value={test.sourceSound.sourceUrl}
                onChange={value => handleSourceSoundSourceUrlChange(value, index)}
              />
            </FormItem>
            <FormItem label={t('common:playbackRange')} columns="editor">
              <div className={inputAndButtonClassName}>
                <MediaRangeReadonlyInput
                  sourceUrl={test.sourceSound.sourceUrl}
                  playbackRange={test.sourceSound.playbackRange}
                />
                <MediaRangeSelector
                  sourceUrl={test.sourceSound.sourceUrl}
                  range={test.sourceSound.playbackRange as [number, number]}
                  onRangeChange={value => handleSourceSoundPlaybackRangeChange(value, index)}
                />
              </div>
            </FormItem>
            {renderCopyrightNoticeInput(
              index,
              test.sourceSound.copyrightNotice,
              test.sourceSound.sourceUrl,
              handleSourceSoundCopyrightNoticeChange
            )}
            <FormItem label={t('common:initialVolume')} columns="editor">
              <MediaVolumeSlider
                value={test.sourceSound.initialVolume}
                useValueLabel
                useButton={false}
                showIOSWarning
                onChange={value => handleSourceSoundInitialVolumeChange(value, index)}
              />
            </FormItem>
          </Fragment>
        )}

        {test.soundMode === SOUND_MODE.abcMidi && (
          <FormItem label={t('common:initialVolume')} columns="editor">
            <MediaVolumeSlider
              value={test.abcMidiSound.initialVolume}
              useValueLabel
              useButton={false}
              showIOSWarning
              onChange={value => handleAbcMidiSoundInitialVolumeChange(value, index)}
            />
          </FormItem>
        )}
      </ItemPanel>
    );
  };

  const dragAndDropPanelItems: DragAndDropItem[] = tests.map((test, index) => ({
    key: test.key,
    render: ({ dragHandleProps, isDragged, isOtherDragged }) =>
      renderTestItemPanel({ test, index, dragHandleProps, isDragged, isOtherDragged })
  }));

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem label={t('common:title')} columns="editor">
          <MarkdownInput inline value={content.title} onChange={handleTitleChanged} />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={content.width} onChange={handleWidthChanged} />
        </FormItem>
        <FormItem label={t('testsOrder')} columns="editor">
          <RadioGroup value={content.testsOrder} onChange={handleTestsOrderChange}>
            <RadioButton value={TESTS_ORDER.given}>{t('testsOrderGiven')}</RadioButton>
            <RadioButton value={TESTS_ORDER.random}>{t('testsOrderRandom')}</RadioButton>
          </RadioGroup>
        </FormItem>

        <DragAndDropContainer
          droppableId={droppableIdRef.current}
          items={dragAndDropPanelItems}
          onItemMove={handleMoveTest}
        />
      </Form>

      <Button onClick={handleAddButtonClick}>
        <IconPlus />
        {t('addTest')}
      </Button>
    </div>
  );
}

export default EarTrainingEditor;
