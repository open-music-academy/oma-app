import React, { useState } from 'react';
import Updater from './update-validation.js';
import { useTranslation } from 'react-i18next';
import GapGeniusUtils from './gap-genius-utils.js';
import Info from '../../components/info.jsx';
import EditableInput from './components/editable-input.jsx';
import { Form, Switch, Radio } from 'antd';
import { Tooltip } from '../../components/tooltip.tsx';
import { Button } from '../../components/ui/button.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import MarkdownInput from '../../components/markdown-input.jsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import { FORM_ITEM_LAYOUT, FORM_ITEM_LAYOUT_WITHOUT_LABEL } from '../../domain/constants.js';

export default function GapGeniusEditor({ content, onContentChanged }) {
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

  const updateContent = newContentValues => {
    const safeValues = newContentValues.replacements
      ? { ...newContentValues, replacements: newContentValues.replacements.map(({ rawMatch: _rm, ...r }) => r) }
      : newContentValues;
    onContentChanged({ ...updatedContent, ...safeValues });
  };

  // Handle plugin width in display mode
  const handleWidthChange = value => {
    updateContent({ width: value });
  };

  // Handle text changes
  const onTextChange = event => {
    updateContent({ text: event.target.value });
  };

  // Provide an example to demonstrate the plugin functionalaties
  const onExampleButtonClick = () => {
    let nros;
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
  const onReplacementsChange = (inputLine, itemIndex) => {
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
  const onGameModeSwitchChange = e => {
    const hasFootnotes = e.target.value;
    const replacementCopy = GapGeniusUtils.createNewReplacementObjects(text, hasFootnotes);
    const newText = GapGeniusUtils.updateText(text, replacementCopy, hasFootnotes);
    updateContent({ text: newText, replacements: replacementCopy, footnotes: hasFootnotes });
  };

  // Insert or delete ruslts for example mode input
  const onExampleResultsSwitchChange = value => {
    updateContent({ showFillIns: !value });
  };

  return (
    <div className="EP_Educandu_Gap_Genius_Editor">
      <Form labelAlign="left">
        <Form.Item label={t('switchLabelText')} {...FORM_ITEM_LAYOUT}>
          <div className="flexArea">
            <div className="switchContainer">
              <Tooltip title={t('modeRadios')}>
                {/* antd's radio group passes on no pointer events (until step 9) */}
                <span className="inline-block">
                  <RadioGroup
                    options={radioOptions}
                    onChange={onGameModeSwitchChange}
                    optionType="button"
                    value={footnotes}
                  />
                </span>
              </Tooltip>
            </div>
            <div className="switchContainer" style={{ display: showExample && !footnotes ? 'flex' : 'none' }}>
              <div className="switchlabelLeft">{t('showExampleResult')}</div>
              <Tooltip title={t('switchExample')}>
                <Switch
                  className="customSwitch"
                  defaultChecked={showFillIns}
                  onChange={checked => onExampleResultsSwitchChange(!checked)}
                />
              </Tooltip>
            </div>
          </div>
        </Form.Item>
        <Form.Item label={t('gapText')} {...FORM_ITEM_LAYOUT}>
          <MarkdownInput
            value={text}
            onChange={onTextChange}
            disabled={enableEditorInputs || showExample}
            className="defaultTextColor"
            renderAnchors
          />
        </Form.Item>
        <Form.Item {...FORM_ITEM_LAYOUT_WITHOUT_LABEL}>
          <div className="flexArea">
            <Tooltip title={t('buttonTextInput')}>
              <Button
                className="antBtn"
                variant={enableEditorInputs ? 'default' : 'outline'}
                onClick={onEnableTextInputsClick}
                disabled={showExample}
              >
                {t('keywordsInputMode')}
              </Button>
            </Tooltip>
            <Tooltip title={t('buttonExample')}>
              <Button className="antBtn errorColor" onClick={onExampleButtonClick}>
                {showExample ? t('deleteText') : t('insertText')}
              </Button>
            </Tooltip>
          </div>
        </Form.Item>
        <Form.Item {...FORM_ITEM_LAYOUT_WITHOUT_LABEL}>
          {enableEditorInputs ? (
            <div className="messageArea">{footnotes ? t('inputFootnoteVariables') : t('inputTextVariables')}</div>
          ) : null}
        </Form.Item>
        {enableEditorInputs
          ? replacements.map(item => {
              return (
                <Form.Item
                  key={item.index}
                  label={`${item.index + 1}. ${GapGeniusUtils.createClippedLabelText(item.expression)}`}
                  {...FORM_ITEM_LAYOUT}
                >
                  <EditableInput
                    line={GapGeniusUtils.createInputfromList(item.expression, item.list, footnotes)}
                    footnotes={footnotes}
                    onSave={e => onReplacementsChange(e, item.index)}
                    classname="editable-input"
                  />
                </Form.Item>
              );
            })
          : null}
        <Form.Item label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} {...FORM_ITEM_LAYOUT}>
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </Form.Item>
      </Form>
    </div>
  );
}

GapGeniusEditor.propTypes = {
  ...sectionEditorProps
};
