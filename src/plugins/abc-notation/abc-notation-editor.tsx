import React from 'react';
import { Checkbox } from '../../components/checkbox.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import AbcInput from '../../components/abc-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { AbcNotationContent } from './abc-notation-info.tsx';
import type { CheckboxChangeEvent } from '../../components/checkbox.tsx';
import type { ChangeEvent } from 'react';

function AbcNotationEditor({ content, onContentChanged }: SectionEditorProps<AbcNotationContent>) {
  const { t } = useTranslation('abcNotation');
  const { abcCode, playMidi, width, copyrightNotice } = content;

  const changeContent = (newContentValues: Partial<AbcNotationContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleCurrentAbcCodeChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = event.target.value;
    changeContent({ abcCode: newValue });
  };

  const handlePlayMidiChanged = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    changeContent({ playMidi: checked });
  };

  const handleWidthChanged = (newValue: number) => {
    changeContent({ width: newValue });
  };

  const handleCurrentCopyrightNoticeChanged = (newValue: string) => {
    changeContent({ copyrightNotice: newValue });
  };

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem label={t('abcCode')} columns="full">
          <AbcInput value={abcCode} onChange={handleCurrentAbcCodeChange} debounced />
        </FormItem>
        <FormItem label={t('playMidi')} columns="editor">
          <Checkbox checked={playMidi} onChange={handlePlayMidiChanged} />
        </FormItem>
        <FormItem label={t('common:copyrightNotice')} columns="editor">
          <CopyrightNoticeEditor value={copyrightNotice} onChange={handleCurrentCopyrightNoticeChanged} />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChanged} />
        </FormItem>
      </Form>
    </div>
  );
}

export default AbcNotationEditor;
