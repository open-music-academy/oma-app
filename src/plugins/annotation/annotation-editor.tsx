import React from 'react';
import { Radio } from '../../components/radio.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { BEHAVIOR, INTENT } from './constants.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { AnnotationContent } from './annotation-info.tsx';
import type { ChangeEvent } from 'react';
import type { RadioChangeEvent } from '../../components/radio.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function AnnotationEditor({ content, onContentChanged }: SectionEditorProps<AnnotationContent>) {
  const { t } = useTranslation('annotation');
  const { title, text, behavior, intent, width } = content;

  const updateContent = (newContentValues: Partial<AnnotationContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ title: event.target.value });
  };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ text: event.target.value });
  };

  const handleBehaviorChange = (event: RadioChangeEvent<AnnotationContent['behavior']>) => {
    updateContent({ behavior: event.target.value });
  };

  const handleIntentChange = (event: RadioChangeEvent<AnnotationContent['intent']>) => {
    updateContent({ intent: event.target.value });
  };

  const handleWidthChange = (value: number) => {
    updateContent({ width: value });
  };

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('common:title')} columns="editor">
          <MarkdownInput value={title} onChange={handleTitleChange} inline />
        </FormItem>
        <FormItem label={t('common:text')} columns="editor">
          <MarkdownInput value={text} onChange={handleTextChange} />
        </FormItem>
        <FormItem label={t('behavior')} columns="editor">
          <RadioGroup value={behavior} onChange={handleBehaviorChange}>
            <RadioButton value={BEHAVIOR.expandable}>{t('behavior_expandable')}</RadioButton>
            <RadioButton value={BEHAVIOR.collapsible}>{t('behavior_collapsible')}</RadioButton>
            <RadioButton value={BEHAVIOR.static}>{t('behavior_static')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label={t('intent')} columns="editor">
          <RadioGroup value={intent} onChange={handleIntentChange}>
            <RadioButton value={INTENT.neutral}>{t('intent_neutral')}</RadioButton>
            <RadioButton value={INTENT.confirm}>{t('intent_confirm')}</RadioButton>
            <RadioButton value={INTENT.inform}>{t('intent_inform')}</RadioButton>
            <RadioButton value={INTENT.warn}>{t('intent_warn')}</RadioButton>
            <RadioButton value={INTENT.discourage}>{t('intent_discourage')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}
