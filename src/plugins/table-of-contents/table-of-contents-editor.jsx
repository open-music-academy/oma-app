import React from 'react';
import { useTranslation } from 'react-i18next';
import StepSlider from '../../components/step-slider.tsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import { Form, FormItem } from '../../components/form.tsx';

export default function TableOfContentsEditor({ content, onContentChanged }) {
  const { t } = useTranslation('tableOfContents');
  const { minLevel, maxLevel, text } = content;

  const triggerContentChanged = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleLevelRangeChange = ([newMinLevel, newMaxLevel]) => {
    triggerContentChanged({ minLevel: newMinLevel, maxLevel: newMaxLevel });
  };

  const handleTextChange = event => {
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

TableOfContentsEditor.propTypes = {
  ...sectionEditorProps
};
