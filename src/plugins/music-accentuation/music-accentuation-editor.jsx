import React from 'react';
import { Radio } from '../../components/radio.tsx';
import classNames from 'classnames';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import { BEHAVIOR, ICON, COLOR_SCHEME } from './constants.js';
import MarkdownInput from '../../components/markdown-input.jsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import MusicAccentuationIconRenderer from './music-accentuation-icon-renderer.jsx';
import { Form, FormItem } from '../../components/form.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

export default function MusicAccentuationEditor({ content, onContentChanged }) {
  const { t } = useTranslation('musicAccentuation');
  const { title, text, behavior, icon, colorScheme, width } = content;

  const updateContent = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleTitleChange = event => {
    updateContent({ title: event.target.value });
  };

  const handleIconChange = event => {
    updateContent({ icon: event.target.value });
  };

  const handleColorSchemeChange = event => {
    updateContent({ colorScheme: event.target.value });
  };

  const handleBehaviorChange = event => {
    updateContent({ behavior: event.target.value });
  };

  const handleTextChange = event => {
    updateContent({ text: event.target.value });
  };

  const handleWidthChange = value => {
    updateContent({ width: value });
  };

  const renderIconRadio = iconValue => {
    return (
      <Radio key={iconValue} className="MusicAccentuationEditor-iconRadio" value={iconValue}>
        <div className="MusicAccentuationEditor-iconRadioLabel grid grid-flow-col place-content-start items-center gap-2.5 pl-[5px]">
          <MusicAccentuationIconRenderer
            className="MusicAccentuationEditor-iconRadioIcon min-w-[25px] text-[1.5em]"
            icon={iconValue}
          />
          {t(`icon_${iconValue}`)}
        </div>
      </Radio>
    );
  };

  const renderColorSchemeRadio = colorSchemeValue => {
    const colorBlockClassName = classNames(
      'MusicAccentuation-colorScheme',
      'MusicAccentuation-colorScheme--editor',
      `MusicAccentuation-colorScheme--${colorSchemeValue}`
    );

    return (
      <Radio
        key={colorSchemeValue}
        className="MusicAccentuationEditor-colorSchemeRadio grid grid-flow-col items-center"
        value={colorSchemeValue}
      >
        <div className={colorBlockClassName} />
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
    <div className="MusicAccentuationEditor">
      <Form labelAlign="left">
        <FormItem label={t('common:title')} columns="editor">
          <MarkdownInput value={title} onChange={handleTitleChange} inline />
        </FormItem>
        <FormItem label={t('icon')} columns="editor">
          <RadioGroup
            className="MusicAccentuationEditor-radioGroup grid grid-cols-[1fr_1fr] place-items-start gap-2.5 phone:grid-flow-row phone:grid-cols-[auto]"
            value={icon}
            onChange={handleIconChange}
          >
            {sortedIcons.map(renderIconRadio)}
          </RadioGroup>
        </FormItem>
        <FormItem label={t('colorScheme')} columns="editor">
          <RadioGroup
            className="MusicAccentuationEditor-radioGroup grid grid-cols-[1fr_1fr] place-items-start gap-2.5 phone:grid-flow-row phone:grid-cols-[auto]"
            value={colorScheme}
            onChange={handleColorSchemeChange}
          >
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

MusicAccentuationEditor.propTypes = {
  ...sectionEditorProps
};
