import React from 'react';
import Info from '../../components/info.jsx';
import { Form } from 'antd';
import { Input } from '../../components/input.tsx';
import { Checkbox } from '../../components/checkbox.tsx';
import { useTranslation } from 'react-i18next';
import StepSlider from '../../components/step-slider.jsx';
import { FORM_ITEM_LAYOUT } from '../../domain/constants.js';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import { useNumberWithUnitFormat } from '../../components/locale-context.jsx';

const FormItem = Form.Item;

function IframeEditor({ content, onContentChanged }) {
  const { t } = useTranslation('iframe');
  const pxFormatter = useNumberWithUnitFormat({ unit: 'px', useGrouping: false });

  const { url, width } = content;

  const changeContent = newContentValues => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleExternalUrlValueChanged = event => {
    const { value } = event.target;
    changeContent({ url: value });
  };

  const handleWidthValueChanged = value => {
    changeContent({ width: value });
  };

  const handleHeightValueChanged = value => {
    changeContent({ height: value });
  };

  const handleIsBorderVisibleValueChanged = event => {
    const { checked } = event.target;
    changeContent({ isBorderVisible: checked });
  };

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem {...FORM_ITEM_LAYOUT} label={t('common:url')}>
          <Input value={url} onChange={handleExternalUrlValueChanged} />
        </FormItem>
        <Form.Item label={t('common:border')} {...FORM_ITEM_LAYOUT}>
          <Checkbox checked={content.isBorderVisible} onChange={handleIsBorderVisibleValueChanged} />
        </Form.Item>
        <Form.Item label={t('height')} {...FORM_ITEM_LAYOUT}>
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
        </Form.Item>
        <Form.Item label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} {...FORM_ITEM_LAYOUT}>
          <ObjectWidthSlider value={width} onChange={handleWidthValueChanged} />
        </Form.Item>
      </Form>
    </div>
  );
}

IframeEditor.propTypes = {
  ...sectionEditorProps
};

export default IframeEditor;
