import React, { useState } from 'react';
import Updater from './update-validation.ts';
import { useTranslation } from 'react-i18next';
import GapGeniusUtils from './gap-genius-utils.ts';
import Info from '../../components/info.tsx';
import EditableInput from './components/editable-input.tsx';
import { Switch } from '../../components/switch.tsx';
import { Radio } from '../../components/radio.tsx';
import { Tooltip } from '../../components/tooltip.tsx';
import { Button } from '../../components/ui/button.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { GapGeniusContent } from './gap-genius-info.tsx';
import type { ChangeEvent } from 'react';
import type { Replacement } from './gap-genius-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { TextReplacement } from './gap-genius-utils.ts';

export default function GapGeniusEditor({ content, onContentChanged }: SectionEditorProps<GapGeniusContent>) {
  const updatedContent = Updater.sanitizeContent(content);
  const { width, text, cacheText, footnotes, showExample, showFillIns, replacements } = updatedContent;
  const [enableEditorInputs, setEnableEditorInputs] = useState(false);

  const { t } = useTranslation('musikisum/educandu-plugin-gap-genius');

  // Radio group options
  const RadioGroup = Radio.Group;
  const radioOptions = [
    {
      label: t('gameMode'),
      value: false
    },
    {
      label: t('footNoteMode'),
      value: true
    }
  ];

  const updateContent = (newContentValues: Partial<GapGeniusContent>) => {
    const safeValues = newContentValues.replacements
      ? {
          ...newContentValues,
          replacements: newContentValues.replacements.map(
            ({ rawMatch: _rm, ...r }: Partial<TextReplacement> & Replacement) => r
          )
        }
      : newContentValues;
    onContentChanged({ ...updatedContent, ...safeValues });
  };

  // Handle plugin width in display mode
  const handleWidthChange = (value: number) => {
    updateContent({ width: value });
  };

  // Handle text changes
  const onTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ text: event.target.value });
  };

  // Provide an example to demonstrate the plugin functionalaties
  const onExampleButtonClick = () => {
    let nros: TextReplacement[];
    if (!showExample) {
      const exampleText = GapGeniusUtils.exampleText;
      nros = GapGeniusUtils.createNewReplacementObjects(exampleText, footnotes);
      const temp = text;
      updateContent({ text: exampleText, cacheText: temp, replacements: nros, showExample: !showExample });
    } else {
      nros = GapGeniusUtils.createNewReplacementObjects(cacheText, footnotes);
      updateContent({
        text: cacheText,
        cacheText: '',
        replacements: nros,
        showExample: !showExample,
        showFillIns: false
      });
    }
  };

  // Enable text input fields
  const onEnableTextInputsClick = () => {
    const nros = GapGeniusUtils.createNewReplacementObjects(text, footnotes);
    setEnableEditorInputs(!enableEditorInputs);
    updateContent({ replacements: nros });
  };

  // Save input field content after press save button
  const onReplacementsChange = (inputLine: string, itemIndex: number) => {
    const replacementCopy = cloneDeep(replacements);
    const item = replacementCopy[itemIndex];
    const tempList = GapGeniusUtils.createListFromInputLine(inputLine, item.expression, footnotes);
    replacementCopy[itemIndex] = {
      ...item,
      gaptext: inputLine,
      list: tempList
    };
    const newText = GapGeniusUtils.updateText(text, replacementCopy, footnotes);
    updateContent({ text: newText, replacements: replacementCopy });
  };

  // Radio buttons to set the mode
  const onGameModeSwitchChange = (e: RadioChangeEvent<boolean>) => {
    const hasFootnotes = e.target.value;
    const replacementCopy = GapGeniusUtils.createNewReplacementObjects(text, hasFootnotes);
    const newText = GapGeniusUtils.updateText(text, replacementCopy, hasFootnotes);
    updateContent({ text: newText, replacements: replacementCopy, footnotes: hasFootnotes });
  };

  // Insert or delete ruslts for example mode input
  const onExampleResultsSwitchChange = (value: boolean) => {
    updateContent({ showFillIns: !value });
  };

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('switchLabelText')} columns="editor">
          <div className="flex w-full justify-between">
            <div className="flex">
              <Tooltip title={t('modeRadios')}>
                <RadioGroup
                  options={radioOptions}
                  onChange={onGameModeSwitchChange}
                  optionType="button"
                  value={footnotes}
                />
              </Tooltip>
            </div>
            <div style={{ display: showExample && !footnotes ? 'flex' : 'none' }}>
              <div className="mr-1.5">{t('showExampleResult')}</div>
              <Tooltip title={t('switchExample')}>
                <Switch defaultChecked={showFillIns} onChange={checked => onExampleResultsSwitchChange(!checked)} />
              </Tooltip>
            </div>
          </div>
        </FormItem>
        <FormItem label={t('gapText')} columns="editor">
          <MarkdownInput
            value={text}
            onChange={onTextChange}
            disabled={enableEditorInputs || showExample}
            renderAnchors
          />
        </FormItem>
        <FormItem columns="editor-without-label">
          <div className="flex w-full justify-between">
            <Tooltip title={t('buttonTextInput')}>
              <Button
                className="w-[30%]"
                variant={enableEditorInputs ? 'default' : 'outline'}
                onClick={onEnableTextInputsClick}
                disabled={showExample}
              >
                {t('keywordsInputMode')}
              </Button>
            </Tooltip>
            <Tooltip title={t('buttonExample')}>
              <Button
                className="w-[30%] bg-destructive not-disabled:hover:bg-destructive-hover"
                onClick={onExampleButtonClick}
              >
                {showExample ? t('deleteText') : t('insertText')}
              </Button>
            </Tooltip>
          </div>
        </FormItem>
        <FormItem columns="editor-without-label">
          {enableEditorInputs ? (
            <div className="font-bold text-success">
              {footnotes ? t('inputFootnoteVariables') : t('inputTextVariables')}
            </div>
          ) : null}
        </FormItem>
        {enableEditorInputs
          ? replacements.map(item => {
              return (
                <FormItem
                  key={item.index}
                  label={`${item.index + 1}. ${GapGeniusUtils.createClippedLabelText(item.expression)}`}
                  columns="editor"
                >
                  <EditableInput
                    line={GapGeniusUtils.createInputfromList(item.expression, item.list, footnotes)}
                    footnotes={footnotes}
                    onSave={e => onReplacementsChange(e, item.index)}
                  />
                </FormItem>
              );
            })
          : null}
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}
