import React from 'react';
import { Radio } from '../../components/radio.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { IMAGE_POSITION } from './constants.ts';
import UrlInput from '../../components/url-input.tsx';
import StepSlider from '../../components/step-slider.tsx';
import { ensureIsExcluded } from '../../utils/array-utils.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import { useNumberWithUnitFormat } from '../../components/locale-context.tsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MarkdownWithImageContent } from './markdown-with-image-info.tsx';
import type { ChangeEvent } from 'react';
import type { RadioChangeEvent } from '../../components/radio.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function MarkdownWithImageEditor({
  content,
  onContentChanged
}: SectionEditorProps<MarkdownWithImageContent>) {
  const { t } = useTranslation('markdownWithImage');
  const emFormatter = useNumberWithUnitFormat({ unit: 'em' });

  const { text, textOffsetInEm, width, image } = content;

  const changeContent = (newContentValues: Partial<MarkdownWithImageContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    changeContent({ text: event.target.value });
  };

  const handleTextOffsetInEmChange = (value: number) => {
    changeContent({ textOffsetInEm: value });
  };

  const handleWidthChange = (value: number) => {
    changeContent({ width: value });
  };

  const handleImageSourceUrlChange = (value: string) => {
    const newImage = { ...image, sourceUrl: value };
    changeContent({ image: newImage });
  };

  const handleImageCopyrightNoticeChange = (value: string) => {
    changeContent({ image: { ...image, copyrightNotice: value } });
  };

  const handleImageWidthChange = (value: number) => {
    changeContent({ image: { ...image, width: value } });
  };

  const handleImagePositionChange = (event: RadioChangeEvent<MarkdownWithImageContent['image']['position']>) => {
    const { value } = event.target;
    changeContent({ image: { ...image, position: value } });
  };

  const allowedImageSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('common:text')} columns="editor">
          <MarkdownInput value={text} onChange={handleTextChange} renderAnchors />
        </FormItem>
        <FormItem label={<Info tooltip={t('textOffsetInfo')}>{t('textOffsetLabel')}</Info>} columns="editor">
          <StepSlider
            min={0}
            max={2}
            step={0.25}
            marksStep={0.25}
            labelsStep={0.5}
            value={textOffsetInEm}
            formatter={emFormatter}
            onChange={handleTextOffsetInEmChange}
          />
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
        <FormItem label={t('imagePosition')} columns="editor">
          <RadioGroup value={image.position} onChange={handleImagePositionChange}>
            <RadioButton value={IMAGE_POSITION.left}>{t('left')}</RadioButton>
            <RadioButton value={IMAGE_POSITION.right}>{t('right')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem
          className="mt-5"
          label={<Info tooltip={t('imageWidthInfo')}>{t('imageWidth')}</Info>}
          columns="editor"
        >
          <ObjectWidthSlider value={image.width} onChange={handleImageWidthChange} />
        </FormItem>
        <FormItem
          className="mt-5"
          label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>}
          columns="editor"
        >
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}
