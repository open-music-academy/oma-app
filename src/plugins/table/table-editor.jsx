import React from 'react';
import { Radio } from '../../components/radio.tsx';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import TableDesigner from './table-designer.jsx';
import { COLUMN_DISTRIBUTION } from './table-utils.js';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import { Form, FormItem } from '../../components/form.tsx';
import { panelClassName } from '../../components/utility-classes.ts';

function TableEditor({ content, onContentChanged }) {
  const { t } = useTranslation('table');

  const { columnDistribution, width } = content;

  const updateContent = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleColumnDistributionChange = event => {
    updateContent({ columnDistribution: event.target.value });
  };

  const handleWidthChange = newValue => {
    updateContent({ width: newValue });
  };

  return (
    <div className="TableEditor">
      <Form labelAlign="left">
        <FormItem label={t('columnDistribution')} columns="editor">
          <Radio.Group value={columnDistribution} onChange={handleColumnDistributionChange}>
            <Radio.Button value={COLUMN_DISTRIBUTION.automatic}>{t('columnDistribution_automatic')}</Radio.Button>
            <Radio.Button value={COLUMN_DISTRIBUTION.even}>{t('columnDistribution_even')}</Radio.Button>
          </Radio.Group>
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
      <div className={panelClassName}>
        <TableDesigner content={content} onContentChange={updateContent} />
      </div>
    </div>
  );
}

TableEditor.propTypes = {
  ...sectionEditorProps
};

export default TableEditor;
