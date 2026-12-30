import React from 'react';
import { Radio } from '../../components/radio.tsx';
import { COLLAPSIBLE_SURFACE_CLASSES } from '../../components/collapsible.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { BEHAVIOR, ICON, COLOR_SCHEME } from './constants.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import MusicAccentuationIconRenderer from './music-accentuation-icon-renderer.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MusicAccentuationContent } from './music-accentuation-info.tsx';
import type { ChangeEvent } from 'react';
import type { RadioChangeEvent } from '../../components/radio.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function MusicAccentuationEditor({
  content,
  onContentChanged
}: SectionEditorProps<MusicAccentuationContent>) {
  const { t } = useTranslation('musicAccentuation');
  const { title, text, behavior, icon, colorScheme, width } = content;

  const updateContent = (newContentValues: Partial<MusicAccentuationContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ title: event.target.value });
  };

  const handleIconChange = (event: RadioChangeEvent<MusicAccentuationContent['icon']>) => {
    updateContent({ icon: event.target.value });
  };

  const handleColorSchemeChange = (event: RadioChangeEvent<MusicAccentuationContent['colorScheme']>) => {
    updateContent({ colorScheme: event.target.value });
  };

  const handleBehaviorChange = (event: RadioChangeEvent<MusicAccentuationContent['behavior']>) => {
    updateContent({ behavior: event.target.value });
  };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ text: event.target.value });
  };

  const handleWidthChange = (value: number) => {
    updateContent({ width: value });
  };

  const renderIconRadio = (iconValue: MusicAccentuationContent['icon']) => {
    return (
      <Radio key={iconValue} value={iconValue}>
        <div className="grid grid-flow-col place-content-start items-center gap-2.5 pl-[5px]">
          <MusicAccentuationIconRenderer className="min-w-[25px] text-[1.5em]" icon={iconValue} />
          {t(`icon_${iconValue}`)}
        </div>
      </Radio>
    );
  };

  const renderColorSchemeRadio = (colorSchemeValue: MusicAccentuationContent['colorScheme']) => {
    return (
      <Radio key={colorSchemeValue} value={colorSchemeValue}>
        <div
          className={`h-[30px] w-[100px] rounded-md border pl-2.5 ${COLLAPSIBLE_SURFACE_CLASSES[colorSchemeValue]}`}
        />
      </Radio>
    );
  };

  const sortedIcons = [
    ICON.assignment,
    ICON.harmony,
    ICON.hint,
    ICON.melody,
    ICON.movement,
    ICON.playing,
    ICON.reading,
    ICON.research,
    ICON.rhythm,
    ICON.standardSolution
  ];

  const sortedColorSchemes = [
    COLOR_SCHEME.red,
    COLOR_SCHEME.orange,
    COLOR_SCHEME.pink,
    COLOR_SCHEME.lila,
    COLOR_SCHEME.yellow,
    COLOR_SCHEME.green,
    COLOR_SCHEME.khaki,
    COLOR_SCHEME.blue
  ];

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('common:title')} columns="editor">
          <MarkdownInput value={title} onChange={handleTitleChange} inline />
        </FormItem>
        <FormItem label={t('icon')} columns="editor">
          <RadioGroup value={icon} onChange={handleIconChange}>
            {sortedIcons.map(renderIconRadio)}
          </RadioGroup>
        </FormItem>
        <FormItem label={t('colorScheme')} columns="editor">
          <RadioGroup value={colorScheme} onChange={handleColorSchemeChange}>
            {sortedColorSchemes.map(renderColorSchemeRadio)}
          </RadioGroup>
        </FormItem>
        <FormItem label={t('behavior')} columns="editor">
          <RadioGroup value={behavior} onChange={handleBehaviorChange}>
            <RadioButton value={BEHAVIOR.expandable}>{t('behavior_expandable')}</RadioButton>
            <RadioButton value={BEHAVIOR.collapsible}>{t('behavior_collapsible')}</RadioButton>
            <RadioButton value={BEHAVIOR.static}>{t('behavior_static')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label={t('common:text')} columns="editor">
          <MarkdownInput value={text} onChange={handleTextChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}
