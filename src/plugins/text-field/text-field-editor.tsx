import React from 'react';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { InputNumber } from '../../components/input-number.tsx';
import { Radio } from '../../components/radio.tsx';
import { TEXT_FIELD_MODE } from './constants.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { TextFieldContent } from './text-field-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { ChangeEvent } from 'react';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

export default function TextFieldEditor({ content, onContentChanged }: SectionEditorProps<TextFieldContent>) {
  const { t } = useTranslation('textField');
  const { mode, label, maxLength, width } = content;

  const updateContent = (newContentValues: Partial<TextFieldContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleModeChange = (event: RadioChangeEvent<TextFieldContent['mode']>) => {
    updateContent({ mode: event.target.value });
  };

  const handleLabelChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ label: event.target.value });
  };

  const handleMaxLengthChange = (value: number | null) => {
    updateContent({ maxLength: value || 0 });
  };

  const handleWidthChange = (value: number) => {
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
