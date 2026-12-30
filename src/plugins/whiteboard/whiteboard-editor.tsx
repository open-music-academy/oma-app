import React from 'react';
import { Checkbox } from '../../components/checkbox.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import UrlInput from '../../components/url-input.tsx';
import { ensureIsExcluded } from '../../utils/array-utils.js';
import MarkdownInput from '../../components/markdown-input.tsx';
import { OPTIMAL_VIEWPORT_WIDTH_FACTOR } from './constants.ts';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { SOURCE_TYPE } from '../../domain/constants.js';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import ExtendedAspectRatioPicker from '../../components/extended-aspect-ratio-picker.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { WhiteboardContent } from './whiteboard-info.tsx';
import type { ChangeEvent } from 'react';
import type { CheckboxChangeEvent } from '../../components/checkbox.tsx';

const allowedImageSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);

export default function WhiteboardEditor({ content, onContentChanged }: SectionEditorProps<WhiteboardContent>) {
  const { t } = useTranslation('whiteboard');
  const { label, width, aspectRatio, image } = content;

  const updateContent = (newContentValues: Partial<WhiteboardContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleLabelChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ label: event.target.value });
  };

  const handleWidthChange = (value: number) => {
    updateContent({ width: value, viewportWidth: value * OPTIMAL_VIEWPORT_WIDTH_FACTOR });
  };

  const handleAspectRatioChange = (value: WhiteboardContent['aspectRatio']) => {
    updateContent({ aspectRatio: value });
  };

  const handleIsBorderVisibleValueChanged = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    updateContent({ isBorderVisible: checked });
  };

  const handleImageSourceUrlChange = (value: string) => {
    const newImage = { ...image, sourceUrl: value };

    updateContent({ image: newImage });
  };

  const handleImageCopyrightNoticeChange = (value: string) => {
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
