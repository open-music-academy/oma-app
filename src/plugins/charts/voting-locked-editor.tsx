import React from 'react';
import { useTranslation } from 'react-i18next';
import Info from '../../components/info.tsx';
import { BEHAVIOR, COLOR_PALETTE } from './charts-info.tsx';
import { Input } from '../../components/input.tsx';
import { InputNumber } from '../../components/input-number.tsx';
import { Radio } from '../../components/radio.tsx';
import { Alert } from '../../components/alert.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { FormItem } from '../../components/form.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { Behavior, ColorPalette, VotingContent } from './charts-info.tsx';

type VotingLockedEditorProps = {
  content: VotingContent;
  onContentChanged: (content: VotingContent) => void;
};

export default function VotingLockedEditor({ content, onContentChanged }: VotingLockedEditorProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-charts');
  const updateContent = (newValues: Partial<VotingContent>) => onContentChanged({ ...content, ...newValues });
  const axisMin = content.axisMin ?? null;
  const axisMax = content.axisMax ?? null;
  const axisRangeInvalid = axisMin !== null && axisMax !== null && axisMin >= axisMax;
  return (
    <React.Fragment>
      <Alert type="info" showIcon message={t('votingLockedHint')} style={{ marginBottom: 16 }} />
      <FormItem label={t('colorPalette')} columns="editor">
        <Radio.Group
          value={content.colorPalette ?? COLOR_PALETTE.tableau}
          onChange={(e: RadioChangeEvent<ColorPalette>) => updateContent({ colorPalette: e.target.value })}
        >
          <Radio.Button value={COLOR_PALETTE.tableau}>{t('colorPaletteTableau')}</Radio.Button>
          <Radio.Button value={COLOR_PALETTE.set2}>{t('colorPaletteSet2')}</Radio.Button>
        </Radio.Group>
      </FormItem>
      <FormItem
        label={t('valueAxis')}
        columns="editor"
        status={axisRangeInvalid ? 'error' : ''}
        help={axisRangeInvalid ? t('axisRangeError') : null}
      >
        <div className="inline-flex gap-2 items-center">
          <span>{t('min')}:</span>
          <InputNumber
            placeholder={t('auto')}
            value={axisMin}
            onChange={v => updateContent({ axisMin: v })}
            style={{ width: 90 }}
          />
          <span>{t('max')}:</span>
          <InputNumber
            placeholder={t('auto')}
            value={axisMax}
            onChange={v => updateContent({ axisMax: v })}
            style={{ width: 90 }}
          />
        </div>
      </FormItem>
      <FormItem label={t('behavior')} columns="editor">
        <Radio.Group
          value={content.behavior ?? BEHAVIOR.static}
          onChange={(e: RadioChangeEvent<Behavior>) => updateContent({ behavior: e.target.value })}
        >
          <Radio.Button value={BEHAVIOR.expandable}>{t('behavior_expandable')}</Radio.Button>
          <Radio.Button value={BEHAVIOR.collapsible}>{t('behavior_collapsible')}</Radio.Button>
          <Radio.Button value={BEHAVIOR.static}>{t('behavior_static')}</Radio.Button>
        </Radio.Group>
      </FormItem>
      <FormItem label={t('title')} columns="editor">
        <Input
          placeholder={t('votingResultsTitle')}
          value={content.title ?? ''}
          onChange={e => updateContent({ title: e.target.value })}
        />
      </FormItem>
      <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
        <ObjectWidthSlider value={content.width ?? 100} onChange={value => updateContent({ width: value })} />
      </FormItem>
    </React.Fragment>
  );
}
