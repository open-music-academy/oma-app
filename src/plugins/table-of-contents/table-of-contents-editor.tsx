import React from 'react';
import { useTranslation } from 'react-i18next';
import StepSlider from '../../components/step-slider.tsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { TableOfContentsContent } from './table-of-contents-info.tsx';
import type { ChangeEvent } from 'react';

export default function TableOfContentsEditor({
  content,
  onContentChanged
}: SectionEditorProps<TableOfContentsContent>) {
  const { t } = useTranslation('tableOfContents');
  const { minLevel, maxLevel, text } = content;

  const triggerContentChanged = (newContentValues: Partial<TableOfContentsContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleLevelRangeChange = ([newMinLevel, newMaxLevel]: number[]) => {
    triggerContentChanged({ minLevel: newMinLevel, maxLevel: newMaxLevel });
  };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    triggerContentChanged({ text: event.target.value });
  };

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('levelRange')} columns="editor">
          <StepSlider
            range
            min={1}
            max={6}
            step={1}
            labelsStep={1}
            value={[minLevel, maxLevel]}
            onChange={handleLevelRangeChange}
          />
        </FormItem>
        <FormItem label={t('common:text')} columns="editor">
          <MarkdownInput value={text} onChange={handleTextChange} />
        </FormItem>
      </Form>
    </div>
  );
}
