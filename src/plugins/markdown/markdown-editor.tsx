import React from 'react';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { Form, FormItem } from '../../components/form.tsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MarkdownContent } from './markdown-info.tsx';
import type { ChangeEvent } from 'react';

export default function MarkdownEditor({ content, onContentChanged }: SectionEditorProps<MarkdownContent>) {
  const { t } = useTranslation('markdown');
  const { text, width } = content;

  const updateContent = (newContentValues: Partial<MarkdownContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleTextChanged = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ text: event.target.value });
  };

  const handleWidthChange = (value: number) => {
    updateContent({ width: value });
  };

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('common:text')} columns="editor">
          <MarkdownInput value={text} onChange={handleTextChanged} renderAnchors />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}
