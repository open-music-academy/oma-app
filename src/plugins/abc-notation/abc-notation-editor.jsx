import React from 'react';
import { Checkbox } from '../../components/checkbox.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import AbcInput from '../../components/abc-input.jsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import { Form, FormItem } from '../../components/form.tsx';

function AbcNotationEditor({ content, onContentChanged }) {
  const { t } = useTranslation('abcNotation');
  const { abcCode, playMidi, width, copyrightNotice } = content;

  const changeContent = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleCurrentAbcCodeChange = event => {
    const newValue = event.target.value;
    changeContent({ abcCode: newValue });
  };

  const handlePlayMidiChanged = event => {
    const { checked } = event.target;
    changeContent({ playMidi: checked });
  };

  const handleWidthChanged = newValue => {
    changeContent({ width: newValue });
  };

  const handleCurrentCopyrightNoticeChanged = newValue => {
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

AbcNotationEditor.propTypes = {
  ...sectionEditorProps
};

export default AbcNotationEditor;
