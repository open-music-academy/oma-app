import React from 'react';
import { Checkbox } from '../../components/checkbox.tsx';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import UrlInput from '../../components/url-input.tsx';
import { ensureIsExcluded } from '../../utils/array-utils.js';
import MarkdownInput from '../../components/markdown-input.tsx';
import { OPTIMAL_VIEWPORT_WIDTH_FACTOR } from './constants.js';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import { SOURCE_TYPE } from '../../domain/constants.js';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.jsx';
import ExtendedAspectRatioPicker from '../../components/extended-aspect-ratio-picker.tsx';
import { Form, FormItem } from '../../components/form.tsx';

const allowedImageSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);

export default function WhiteboardEditor({ content, onContentChanged }) {
  const { t } = useTranslation('whiteboard');
  const { label, width, aspectRatio, image } = content;

  const updateContent = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleLabelChange = event => {
    updateContent({ label: event.target.value });
  };

  const handleWidthChange = value => {
    updateContent({ width: value, viewportWidth: value * OPTIMAL_VIEWPORT_WIDTH_FACTOR });
  };

  const handleAspectRatioChange = value => {
    updateContent({ aspectRatio: value });
  };

  const handleIsBorderVisibleValueChanged = event => {
    const { checked } = event.target;
    updateContent({ isBorderVisible: checked });
  };

  const handleImageSourceUrlChange = value => {
    const newImage = { ...image, sourceUrl: value };

    updateContent({ image: newImage });
  };

  const handleImageCopyrightNoticeChange = value => {
    updateContent({ image: { ...image, copyrightNotice: value } });
  };
  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('common:label')} columns="editor">
          <MarkdownInput inline value={label} onChange={handleLabelChange} />
        </FormItem>
        <FormItem columns="editor" label={t('common:imageUrl')}>
          <UrlInput
            value={image.sourceUrl}
            onChange={handleImageSourceUrlChange}
            allowedSourceTypes={allowedImageSourceTypes}
          />
        </FormItem>
        <FormItem label={t('common:copyrightNotice')} columns="editor">
          <CopyrightNoticeEditor
            value={image.copyrightNotice}
            sourceUrl={image.sourceUrl}
            onChange={handleImageCopyrightNoticeChange}
          />
        </FormItem>
        <FormItem label={t('common:border')} columns="editor">
          <Checkbox checked={content.isBorderVisible} onChange={handleIsBorderVisibleValueChanged} />
        </FormItem>
        <FormItem label={t('common:aspectRatio')} columns="editor">
          <ExtendedAspectRatioPicker value={aspectRatio} onChange={handleAspectRatioChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

WhiteboardEditor.propTypes = {
  ...sectionEditorProps
};
