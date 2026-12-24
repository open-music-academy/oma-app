import React from 'react';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import { InputNumber } from '../../components/input-number.tsx';
import { Radio } from '../../components/radio.tsx';
import { TEXT_FIELD_MODE } from './constants.js';
import MarkdownInput from '../../components/markdown-input.tsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import { Form, FormItem } from '../../components/form.tsx';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

export default function TextFieldEditor({ content, onContentChanged }) {
  const { t } = useTranslation('textField');
  const { mode, label, maxLength, width } = content;

  const updateContent = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleModeChange = event => {
    updateContent({ mode: event.target.value });
  };

  const handleLabelChange = event => {
    updateContent({ label: event.target.value });
  };

  const handleMaxLengthChange = value => {
    updateContent({ maxLength: value || 0 });
  };

  const handleWidthChange = value => {
    updateContent({ width: value });
  };

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('mode')} columns="editor">
          <RadioGroup value={mode} onChange={handleModeChange}>
            <RadioButton value={TEXT_FIELD_MODE.singleLine}>{t('mode_singleLine')}</RadioButton>
            <RadioButton value={TEXT_FIELD_MODE.multiLine}>{t('mode_multiLine')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label={t('common:label')} columns="editor">
          <MarkdownInput inline value={label} onChange={handleLabelChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('maxLengthInfo')}>{t('maxLength')}</Info>} columns="editor">
          <InputNumber
            min={0}
            max={Number.MAX_SAFE_INTEGER}
            step={1}
            precision={0}
            value={maxLength}
            onChange={handleMaxLengthChange}
          />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

TextFieldEditor.propTypes = {
  ...sectionEditorProps
};
