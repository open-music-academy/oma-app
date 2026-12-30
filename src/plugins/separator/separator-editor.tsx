import React from 'react';
import { Radio } from '../../components/radio.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import MarkdownInput from '../../components/markdown-input.tsx';
import { COLOR_INTENSITY, TITLE_POSITION } from './constants.ts';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { SeparatorContent } from './separator-info.tsx';
import type { ChangeEvent } from 'react';
import type { RadioChangeEvent } from '../../components/radio.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

function SeparatorEditor({ content, onContentChanged }: SectionEditorProps<SeparatorContent>) {
  const { t } = useTranslation('separator');
  const { title, titlePosition, colorIntensity, width } = content;

  const updateContent = (newContentValues: Partial<SeparatorContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ title: event.target.value });
  };

  const handleTitlePositionChange = (event: RadioChangeEvent<SeparatorContent['titlePosition']>) => {
    updateContent({ titlePosition: event.target.value });
  };

  const handleColorIntensityChange = (event: RadioChangeEvent<SeparatorContent['colorIntensity']>) => {
    updateContent({ colorIntensity: event.target.value });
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
        <FormItem label={t('titlePosition')} columns="editor">
          <RadioGroup value={titlePosition} onChange={handleTitlePositionChange}>
            <RadioButton value={TITLE_POSITION.left}>{t('titlePosition_left')}</RadioButton>
            <RadioButton value={TITLE_POSITION.center}>{t('titlePosition_center')}</RadioButton>
            <RadioButton value={TITLE_POSITION.right}>{t('titlePosition_right')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label={t('colorIntensity')} columns="editor">
          <RadioGroup value={colorIntensity} onChange={handleColorIntensityChange}>
            <RadioButton value={COLOR_INTENSITY.light}>{t('colorIntensity_light')}</RadioButton>
            <RadioButton value={COLOR_INTENSITY.normal}>{t('colorIntensity_normal')}</RadioButton>
            <RadioButton value={COLOR_INTENSITY.dark}>{t('colorIntensity_dark')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

export default SeparatorEditor;
