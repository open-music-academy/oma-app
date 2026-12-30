import React, { useState } from 'react';
import ModelExample from './modelExample.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../../../components/icons/icons.tsx';
import ModelTemplates from '../model-templates.ts';
import uniqueId from '../../../utils/unique-id.ts';
import cloneDeep from '../../../utils/clone-deep.ts';
import { Text } from '../../../components/typography.tsx';
import { Select } from '../../../components/select.tsx';
import { InputNumber } from '../../../components/input-number.tsx';
import { Checkbox } from '../../../components/checkbox.tsx';
import { Tooltip } from '../../../components/tooltip.tsx';
import { Button } from '../../../components/ui/button.tsx';
import type { ProgressionModelsContent } from '../progression-models-info.tsx';
import type { CheckboxChangeEvent } from '../../../components/checkbox.tsx';

type InspectorProps = {
  content: Required<ProgressionModelsContent>;
  updateContent: (newContentValues: Partial<ProgressionModelsContent>) => void;
};

function Inspector({ content, updateContent }: InspectorProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');
  const {
    transposeValue,
    tempo,
    measure,
    measuresPerLine,
    stretchLastLine,
    showDescription,
    hideUpperSystem,
    hideLowerSystem,
    withTies,
    showExample,
    example,
    invertRhythm,
    modelTemplates
  } = content;

  const [exampleName, setExampleName] = useState(showExample ? example.name : 'default');
  const cancelUpbeat = modelTemplates[0]?.name === 'ariaDiFiorenza';

  const handleAddModelButtonClick = () => {
    const modelTemplate = cloneDeep(ModelTemplates.getModelTemplate('cadence'));
    modelTemplate.key = uniqueId.create();
    modelTemplates.push(modelTemplate);
    updateContent({ modelTemplates, selectedModel: 'cadence' });
  };

  const onTransposeValueChange = (value: number) => {
    updateContent({ transposeValue: value });
  };

  const onTempoChange = (number: number | null) => {
    updateContent({ tempo: number as number });
  };

  const onMeasureChange = (event: string) => {
    const tripleMeters = ['3/2', '3/4', '3/8', '6/8'];
    const value = invertRhythm && tripleMeters.includes(event);
    updateContent({ measure: event, withTies: false, invertRhythm: value });
  };

  const onNumberOfMaesuresChange = (number: number | null) => {
    updateContent({ measuresPerLine: number as number });
  };

  const onStretchLastLineChange = (event: CheckboxChangeEvent) => {
    updateContent({ stretchLastLine: event.target.checked });
  };

  const onShowDescriptionChange = (event: CheckboxChangeEvent) => {
    updateContent({ showDescription: event.target.checked });
  };

  const onExampleSelectionChange = (model: string) => {
    if (model && model !== 'default') {
      setExampleName(model);
      const exampleTemplate = cloneDeep(ModelTemplates.getModelTemplate(model));
      updateContent({ example: exampleTemplate.example, showExample: true });
    } else {
      const defaultExample = { name: '', abc: '' };
      updateContent({ example: defaultExample, showExample: false });
    }
  };

  const onHideSystem = (event: CheckboxChangeEvent, direction: 'UPPER' | 'LOWER') => {
    switch (direction) {
      case 'UPPER':
        updateContent({ hideUpperSystem: event.target.checked });
        break;
      case 'LOWER':
        updateContent({ hideLowerSystem: event.target.checked });
        break;
      default:
        break;
    }
  };

  const onWithTiesChange = (event: CheckboxChangeEvent) => {
    updateContent({ withTies: event.target.checked });
  };

  const onInvertRhythmChange = (e: CheckboxChangeEvent) => {
    updateContent({ invertRhythm: e.target.checked });
  };

  const measureOptions = [
    { value: 'C|', label: '2/2' },
    { value: '3/2', label: '3/2' },
    { value: 'C', label: '4/4' },
    ...['2/4', '3/4', '3/8', '6/8', '1/1'].map(value => ({ value, label: value }))
  ];

  const keyOptions = [3, 2, 1, 0, -1, -2, -3].map(value => ({ value, label: t(`Q${value}`) }));

  const exampleOptions = [
    { value: 'default', label: t('modelNameSelect') },
    ...ModelTemplates.getAvailableModels.map(modelName => ({ value: modelName, label: t(modelName) }))
  ];

  const showTooltipText = (checkboxFor: string) => {
    switch (checkboxFor) {
      case 'stretchLastLine':
        return `${t('stretchLastLineTooltip')}`;
      case 'showDescription':
        return `${t('showDescriptionTooltip')}`;
      case 'hideUpperSystem':
        return `${t('hideUpperSystemTooltip')}`;
      case 'hideLowerSystem':
        return `${t('hideLowerSystemTooltip')}`;
      case 'showExampleDescription':
        return `${t('exampleTooltip')} ${showExample ? t(example.name as string) : t('noExample')}.`;
      case 'measurePerLine':
        return `${t('measurePerLineToolTip')}`;
      case 'tempo':
        return `${t('tempoToolTip')}`;
      case 'measure':
        return `${t('measureToolTip')}`;
      case 'transpose':
        return `${t('transposeToolTip')}`;
      case 'invertRhythm':
        return `${t('invertRhythmToolTip')}`;
      case 'withTies':
        return `${t('withTiesToolTip')}`;
      case 'cancelUpbeat':
        return `${t('cancelUpbeatToolTip')}`;
      default:
        return '';
    }
  };

  const createExampleSelect = () => {
    return (
      <div className="flex w-[200px] flex-col">
        <Tooltip title={showTooltipText('showExampleDescription')}>
          <div>
            <Select
              className="block min-h-[30px] w-[180px]"
              defaultValue={exampleName}
              onChange={value => onExampleSelectionChange(value as string)}
              options={exampleOptions}
            />
          </div>
        </Tooltip>
      </div>
    );
  };

  return (
    <div>
      {showExample ? (
        <ModelExample selectedModel={exampleName} example={content.example} updateContent={updateContent} />
      ) : null}
      <div className="flex flex-row flex-wrap items-end gap-[15px]">
        <div className="flex flex-col">
          <Button className="w-[200px]" onClick={handleAddModelButtonClick}>
            <IconPlus />
            {t('addModel')}
          </Button>
        </div>
        <div className="flex flex-col">
          <Text>{t('transposeToolTip')}</Text>
          <Tooltip title={showTooltipText('transpose')}>
            <span className="inline-flex">
              <Select
                className="w-30"
                value={transposeValue}
                onChange={e => onTransposeValueChange(e as number)}
                options={keyOptions}
              />
            </span>
          </Tooltip>
        </div>
        <div className="flex flex-col">
          <Text>{t('measureToolTip')}</Text>
          <Tooltip title={showTooltipText('measure')}>
            <span className="inline-flex">
              <Select
                className="w-20"
                value={measure ?? 'C|'}
                onChange={e => onMeasureChange(e as string)}
                options={measureOptions}
              />
            </span>
          </Tooltip>
        </div>
        <div className="flex flex-col">
          <Text>
            <span>{`${t('tempoToolTip')}`}</span>
          </Text>
          <Tooltip title={showTooltipText('tempo')}>
            <span className="inline-flex">
              <InputNumber
                className="w-20"
                min={10}
                max={180}
                step={10}
                value={tempo ?? 120}
                onChange={e => onTempoChange(e)}
              />
            </span>
          </Tooltip>
        </div>
        <div className="flex flex-col">
          <Text>
            <span>{`${t('measurePerLineToolTip')}`}</span>
          </Text>
          <Tooltip title={showTooltipText('measurePerLine')}>
            <span className="inline-flex">
              <InputNumber
                className="w-20"
                min={2}
                max={10}
                value={measuresPerLine}
                onChange={e => onNumberOfMaesuresChange(e)}
              />
            </span>
          </Tooltip>
        </div>
        <div>{createExampleSelect()}</div>
      </div>
      <div className="flex flex-row flex-wrap items-end gap-[15px] pt-[30px]">
        <div className="mr-[15px] w-[180px]">
          <Text strong className="block">
            {t('displayLayout')}
          </Text>
        </div>
        <Checkbox checked={showDescription} onChange={e => onShowDescriptionChange(e)}>
          <Tooltip title={showTooltipText('showDescription')}>
            <span>{`${t('showDescription')}`}</span>
          </Tooltip>
        </Checkbox>
        <Checkbox checked={stretchLastLine} onChange={e => onStretchLastLineChange(e)}>
          <Tooltip title={showTooltipText('stretchLastLine')}>
            <span>{`${t('stretchLastLine')}`}</span>
          </Tooltip>
        </Checkbox>
        <Checkbox checked={hideUpperSystem} onChange={e => onHideSystem(e, 'UPPER')}>
          <Tooltip title={showTooltipText('hideUpperSystem')}>
            <span>{`${t('hideUpperSystem')}`}</span>
          </Tooltip>
        </Checkbox>
        <Checkbox checked={hideLowerSystem} onChange={e => onHideSystem(e, 'LOWER')}>
          <Tooltip title={showTooltipText('hideLowerSystem')}>
            <span>{`${t('hideLowerSystem')}`}</span>
          </Tooltip>
        </Checkbox>
        {(measure === 'C|' || measure === 'C' || measure === '2/4') && (
          <Checkbox checked={withTies} onChange={e => onWithTiesChange(e)}>
            <Tooltip title={showTooltipText('withTies')}>
              <span>&#9833; &#9833; &#129062; &#119134;</span>
            </Tooltip>
          </Checkbox>
        )}
        {(measure === '3/2' || measure === '3/4' || measure === '3/8') && (
          <Checkbox checked={invertRhythm} onChange={e => onInvertRhythmChange(e)}>
            <Tooltip title={showTooltipText('invertRhythm')}>
              <span>{`${t('invertRhythm')}`}</span>
            </Tooltip>
          </Checkbox>
        )}
        {cancelUpbeat ? (
          <Text>
            <Tooltip title={showTooltipText('cancelUpbeat')}>
              <span>{`${t('cancelUpbeat')}`}</span>
            </Tooltip>
          </Text>
        ) : null}
      </div>
    </div>
  );
}

export default Inspector;
