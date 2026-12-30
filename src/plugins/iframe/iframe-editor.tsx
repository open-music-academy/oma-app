import React from 'react';
import Info from '../../components/info.tsx';
import { Input } from '../../components/input.tsx';
import { Checkbox } from '../../components/checkbox.tsx';
import { useTranslation } from 'react-i18next';
import StepSlider from '../../components/step-slider.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { useNumberWithUnitFormat } from '../../components/locale-context.jsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { IframeContent } from './iframe-info.tsx';
import type { ChangeEvent } from 'react';
import type { CheckboxChangeEvent } from '../../components/checkbox.tsx';

function IframeEditor({ content, onContentChanged }: SectionEditorProps<IframeContent>) {
  const { t } = useTranslation('iframe');
  const pxFormatter = useNumberWithUnitFormat({ unit: 'px', useGrouping: false });

  const { url, width } = content;

  const changeContent = (newContentValues: Partial<IframeContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleExternalUrlValueChanged = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    changeContent({ url: value });
  };

  const handleWidthValueChanged = (value: number) => {
    changeContent({ width: value });
  };

  const handleHeightValueChanged = (value: number) => {
    changeContent({ height: value });
  };

  const handleIsBorderVisibleValueChanged = (event: CheckboxChangeEvent) => {
    const { checked } = event.target;
    changeContent({ isBorderVisible: checked });
  };

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem columns="editor" label={t('common:url')}>
          <Input value={url} onChange={handleExternalUrlValueChanged} />
        </FormItem>
        <FormItem label={t('common:border')} columns="editor">
          <Checkbox checked={content.isBorderVisible} onChange={handleIsBorderVisibleValueChanged} />
        </FormItem>
        <FormItem label={t('height')} columns="editor">
          <StepSlider
            min={100}
            step={10}
            max={1000}
            marksStep={100}
            labelsStep={300}
            value={content.height}
            formatter={pxFormatter}
            onChange={handleHeightValueChanged}
          />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthValueChanged} />
        </FormItem>
      </Form>
    </div>
  );
}

export default IframeEditor;
