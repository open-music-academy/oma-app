import React from 'react';
import { Checkbox } from '../../components/checkbox.tsx';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import StepSlider from '../../components/step-slider.jsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import { MAXIMUM_ALLOWED_UPLOAD_FILE_COUNT } from './constants.js';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import { Form, FormItem } from '../../components/form.tsx';

export default function FileUploadFieldEditor({ content, onContentChanged }) {
  const { t } = useTranslation('fileUploadField');
  const { label, maxCount, width, allowDragAndDrop } = content;

  const updateContent = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleLabelChange = event => {
    updateContent({ label: event.target.value });
  };

  const handleMaxSizeChange = value => {
    updateContent({ maxCount: value || 0 });
  };

  const handleWidthChange = value => {
    updateContent({ width: value });
  };

  const handleAllowDragAndDropChange = event => {
    const { checked } = event.target;
    updateContent({ allowDragAndDrop: checked });
  };

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('common:label')} columns="editor">
          <MarkdownInput inline value={label} onChange={handleLabelChange} />
        </FormItem>
        <FormItem label={t('allowDragAndDrop')} columns="editor">
          <Checkbox checked={allowDragAndDrop} onChange={handleAllowDragAndDropChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('maxCountInfo')}>{t('maxCount')}</Info>} columns="editor">
          <StepSlider
            min={1}
            step={1}
            max={MAXIMUM_ALLOWED_UPLOAD_FILE_COUNT}
            value={maxCount}
            marksStep={1}
            labelsStep={1}
            onChange={handleMaxSizeChange}
          />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

FileUploadFieldEditor.propTypes = {
  ...sectionEditorProps
};
