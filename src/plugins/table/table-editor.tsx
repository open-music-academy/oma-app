import React from 'react';
import { Radio } from '../../components/radio.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import TableDesigner from './table-designer.tsx';
import { COLUMN_DISTRIBUTION } from './table-utils.ts';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import { panelClassName } from '../../components/utility-classes.ts';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { TableContent } from './table-info.tsx';

function TableEditor({ content, onContentChanged }: SectionEditorProps<TableContent>) {
  const { t } = useTranslation('table');

  const { columnDistribution, width } = content;

  const updateContent = (newContentValues: Partial<TableContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleColumnDistributionChange = (event: RadioChangeEvent<TableContent['columnDistribution']>) => {
    updateContent({ columnDistribution: event.target.value });
  };

  const handleWidthChange = (newValue: number) => {
    updateContent({ width: newValue });
  };

  return (
    <div>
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

export default TableEditor;
