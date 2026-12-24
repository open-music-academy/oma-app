import React from 'react';
import { Radio } from '../../components/radio.tsx';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import { IMAGE_POSITION } from './constants.js';
import UrlInput from '../../components/url-input.tsx';
import StepSlider from '../../components/step-slider.jsx';
import { ensureIsExcluded } from '../../utils/array-utils.js';
import MarkdownInput from '../../components/markdown-input.tsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import { SOURCE_TYPE } from '../../domain/constants.js';
import { useNumberWithUnitFormat } from '../../components/locale-context.jsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.jsx';
import { Form, FormItem } from '../../components/form.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function MarkdownWithImageEditor({ content, onContentChanged }) {
  const { t } = useTranslation('markdownWithImage');
  const emFormatter = useNumberWithUnitFormat({ unit: 'em' });

  const { text, textOffsetInEm, width, image } = content;

  const changeContent = newContentValues => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleTextChange = event => {
    changeContent({ text: event.target.value });
  };

  const handleTextOffsetInEmChange = value => {
    changeContent({ textOffsetInEm: value });
  };

  const handleWidthChange = value => {
    changeContent({ width: value });
  };

  const handleImageSourceUrlChange = value => {
    const newImage = { ...image, sourceUrl: value };
    changeContent({ image: newImage });
  };

  const handleImageCopyrightNoticeChange = value => {
    changeContent({ image: { ...image, copyrightNotice: value } });
  };

  const handleImageWidthChange = value => {
    changeContent({ image: { ...image, width: value } });
  };

  const handleImagePositionChange = event => {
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
          className="ImageEditor-widthInput mt-5"
          label={<Info tooltip={t('imageWidthInfo')}>{t('imageWidth')}</Info>}
          columns="editor"
        >
          <ObjectWidthSlider value={image.width} onChange={handleImageWidthChange} />
        </FormItem>
        <FormItem
          className="ImageEditor-widthInput mt-5"
          label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>}
          columns="editor"
        >
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

MarkdownWithImageEditor.propTypes = {
  ...sectionEditorProps
};
