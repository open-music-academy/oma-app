import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconUpload } from '../../components/icons/icons.tsx';
import Info from '../../components/info.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { CHART_TYPE, AXIS_CHART_TYPES, BEHAVIOR, COLOR_PALETTE } from './charts-info.tsx';
import { FileButton } from '../../components/file-button.tsx';
import { Input } from '../../components/input.tsx';
import { InputNumber } from '../../components/input-number.tsx';
import { Radio } from '../../components/radio.tsx';
import { Select } from '../../components/select.tsx';
import { Alert } from '../../components/alert.tsx';
import { parseChartWorkbook, parseChartText, readFile, getDataRange, MAX_UPLOAD_BYTES } from './charts-utils.ts';
import { FormItem } from '../../components/form.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { Behavior, ChartContent, ColorPalette } from './charts-info.tsx';

type UploadResult = {
  fileName: string;
  error: string | null;
  warnings: string[];
  labelCount?: number;
  datasetCount?: number;
};

const renderLines = (text: string) =>
  text.split('\n').map((line, i, arr) => (
    <React.Fragment key={i}>
      {line}
      {i < arr.length - 1 ? <br /> : null}
    </React.Fragment>
  ));

const CHART_TYPE_OPTIONS = [
  { value: CHART_TYPE.bar, labelKey: 'chartTypeBar' },
  { value: CHART_TYPE.barHorizontal, labelKey: 'chartTypeBarHorizontal' },
  { value: CHART_TYPE.line, labelKey: 'chartTypeLine' },
  { value: CHART_TYPE.pie, labelKey: 'chartTypePie' },
  { value: CHART_TYPE.doughnut, labelKey: 'chartTypeDoughnut' },
  { value: CHART_TYPE.radar, labelKey: 'chartTypeRadar' },
  { value: CHART_TYPE.polarArea, labelKey: 'chartTypePolarArea' }
];

type ChartModeEditorProps = {
  content: ChartContent;
  onContentChanged: (content: ChartContent) => void;
};

export default function ChartModeEditor({ content, onContentChanged }: ChartModeEditorProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-charts');
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);

  const updateContent = (newValues: Partial<ChartContent>) => onContentChanged({ ...content, ...newValues });

  const handleFileUpload = (file: File) => {
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadResult({ fileName: file.name, error: 'parseErrorFileTooLarge', warnings: [] });
      return false;
    }
    if (/\.txt$/i.test(file.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        const { chartData, error, warnings } = parseChartText(reader.result as string);
        if (chartData) {
          updateContent({ chartData });
          setUploadResult({
            fileName: file.name,
            error: null,
            warnings,
            labelCount: chartData.labels.length,
            datasetCount: chartData.datasets.length
          });
        } else {
          setUploadResult({ fileName: file.name, error, warnings: [] });
        }
      };
      reader.onerror = () => setUploadResult({ fileName: file.name, error: 'fileReadError', warnings: [] });
      reader.readAsText(file);
    } else {
      readFile(
        file,
        workbook => {
          const { chartData, error, warnings } = parseChartWorkbook(workbook);
          if (chartData) {
            updateContent({ chartData });
            setUploadResult({
              fileName: file.name,
              error: null,
              warnings,
              labelCount: chartData.labels.length,
              datasetCount: chartData.datasets.length
            });
          } else {
            setUploadResult({ fileName: file.name, error, warnings: [] });
          }
        },
        () => setUploadResult({ fileName: file.name, error: 'fileReadError', warnings: [] })
      );
    }
    return false;
  };

  const { chartType, axisMin, axisMax, chartData } = content;
  const showAxisControls = AXIS_CHART_TYPES.has(chartType);
  const dataRange = showAxisControls ? getDataRange(chartData) : null;
  const axisRangeInvalid = typeof axisMin === 'number' && typeof axisMax === 'number' && axisMin >= axisMax;
  const dataFileTooltip = (
    <span>
      {renderLines(t('dataFileInfoSpreadsheet'))}
      <br />
      {renderLines(t('dataFileInfoText'))}
    </span>
  );

  return (
    <React.Fragment>
      <FormItem label={t('chartType')} columns="editor">
        <Select
          value={chartType}
          onChange={value => updateContent({ chartType: value as ChartContent['chartType'] })}
          style={{ width: 220 }}
        >
          {CHART_TYPE_OPTIONS.map(({ value, labelKey }) => (
            <Select.Option key={value} value={value}>
              {t(labelKey)}
            </Select.Option>
          ))}
        </Select>
      </FormItem>
      <FormItem label={<Info tooltip={dataFileTooltip}>{t('dataFile')}</Info>} columns="editor">
        <div className="inline-flex flex-col gap-2" style={{ width: '100%' }}>
          <FileButton accept=".xlsx,.xls,.ods,.csv,.txt" onFiles={files => handleFileUpload(files[0])}>
            <IconUpload />
            {t('chooseFile')}
          </FileButton>
          {!!uploadResult && (
            <div className="inline-flex flex-col gap-2" style={{ width: '100%' }}>
              {uploadResult.error ? (
                <Alert type="error" showIcon message={t(uploadResult.error)} />
              ) : (
                <Alert
                  type="success"
                  showIcon
                  message={t('uploadSuccess', {
                    fileName: uploadResult.fileName,
                    labelCount: uploadResult.labelCount,
                    datasetCount: uploadResult.datasetCount
                  })}
                />
              )}
              {(uploadResult.warnings || []).map(key => (
                <Alert key={key} type="warning" showIcon message={t(key)} />
              ))}
            </div>
          )}
        </div>
      </FormItem>
      {showAxisControls ? (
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
            {!!dataRange && (
              <span style={{ color: '#888', fontSize: 12 }}>
                {t('dataRange', { min: dataRange.min, max: dataRange.max })}
              </span>
            )}
          </div>
        </FormItem>
      ) : null}
      <FormItem label={t('colorPalette')} columns="editor">
        <Radio.Group
          value={content.colorPalette ?? COLOR_PALETTE.tableau}
          onChange={(e: RadioChangeEvent<ColorPalette>) => updateContent({ colorPalette: e.target.value })}
        >
          <Radio.Button value={COLOR_PALETTE.tableau}>{t('colorPaletteTableau')}</Radio.Button>
          <Radio.Button value={COLOR_PALETTE.set2}>{t('colorPaletteSet2')}</Radio.Button>
        </Radio.Group>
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
        <Input value={content.title ?? ''} onChange={e => updateContent({ title: e.target.value })} />
      </FormItem>
      <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
        <ObjectWidthSlider value={content.width ?? 100} onChange={value => updateContent({ width: value })} />
      </FormItem>
    </React.Fragment>
  );
}
