import React from 'react';
import AbcSnippet from './abc-snippet.tsx';
import VoiceSwitch from './voice-switch.tsx';
import { useTranslation } from 'react-i18next';
import ModelProvider from '../model-provider.ts';
import ModelProperties from './model-properties.tsx';
import ModelDescription from './model-description.tsx';
import ModelComposition from '../model-composition.ts';
import { IconArrowUp, IconArrowDown } from '../../../components/icons/icons.tsx';
import { Paragraph, Text } from '../../../components/typography.tsx';
import { Select } from '../../../components/select.tsx';
import { Radio } from '../../../components/radio.tsx';
import { Switch } from '../../../components/switch.tsx';
import { Tooltip } from '../../../components/tooltip.tsx';
import { Button } from '../../../components/ui/button.tsx';
import type { RadioChangeEvent } from '../../../components/radio.tsx';
import type { ProgressionModelsContent } from '../progression-models-info.tsx';

// One column of a model's settings
const SETTINGS_CLASS_NAME =
  'min-h-[180px] py-[5px] [@media(max-width:990px)]:pb-[10px] [@media(max-width:575px)]:mb-[10px] [@media(max-width:575px)]:min-h-0';

type ModelRenderFactoryProps = {
  index: number;
  content: ProgressionModelsContent;
  updateContent: (newContentValues: Partial<ProgressionModelsContent>) => void;
};

export default function ModelRenderFactory({ index, content, updateContent }: ModelRenderFactoryProps) {
  const { modelTemplates } = content;
  const modelTemplate = modelTemplates[index];
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');

  const changeModelTemplateKey = (e: string) => {
    modelTemplates[index].modelKey = e;
    updateContent({ modelTemplates });
  };

  const onArrowButtonClick = (direction: 'up' | 'down') => {
    const voice = modelTemplates[index].radioValue;
    if (direction === 'up') {
      modelTemplates[index].transposeValues[voice] += 1;
    } else {
      modelTemplates[index].transposeValues[voice] -= 1;
    }
    updateContent({ modelTemplates });
  };

  const onRadioChange = (e: RadioChangeEvent<number>) => {
    modelTemplates[index].radioValue = e.target.value;
    updateContent({ modelTemplates });
  };

  const onShowDescriptionChange = (e: boolean) => {
    modelTemplates[index].showDescription = e;
    updateContent({ modelTemplates });
  };

  const getPlayableAbcVoices = () => {
    const voiceModel = ModelProvider.getModel(modelTemplate.name);
    const modelVoices = voiceModel.getVoices(modelTemplate);
    return ModelComposition.getModelAbcOutput('C', 'C|', '1/4', 120, [modelVoices]);
  };

  const showTooltipText = (text: string) => {
    switch (text) {
      case 'transposition':
        return `${t('transpositionToolTip')}`;
      default:
        return '';
    }
  };

  return (
    <div>
      <div className="box-border flex w-full flex-wrap justify-between p-5 [@media(max-width:768px)]:block" key={index}>
        <div className="order-2 box-border flex-[0_1_49%] rounded-[12px] border border-[#8c8c8c] p-5">
          <div>
            <Paragraph
              iconClassName="text-(--oma-primary-dark)"
              copyable={{ text: getPlayableAbcVoices(), tooltips: [t('abcCopyTtBefore'), t('abcCopyTtAfter')] }}
            >
              {t('abcCopy')}
            </Paragraph>
          </div>
          <div>
            <AbcSnippet playableABC={getPlayableAbcVoices()} />
          </div>
        </div>
        <div className="order-1 box-border flex flex-[0_1_49%] flex-row flex-wrap rounded-[12px] border border-[#8c8c8c] p-5 [@media(max-width:768px)]:mt-[2%]">
          <div className="-mx-4 flex flex-row flex-wrap">
            <div className="w-full px-4 min-[576px]:w-1/2 min-[992px]:w-1/3">
              <div className={SETTINGS_CLASS_NAME}>
                <Text strong className="mb-[10px] block">
                  {t('modelKey')}
                </Text>
                <Tooltip title={showTooltipText('selectKeyToolTip')}>
                  <span className="inline-flex">
                    <Select
                      className="min-w-[100px]"
                      value={modelTemplate.modelKey}
                      options={modelTemplate.availableKeys.map(modelKey => ({ value: modelKey, label: t(modelKey) }))}
                      onChange={value => changeModelTemplateKey(value as string)}
                    />
                  </span>
                </Tooltip>
                <ModelProperties index={index} modelTemplates={modelTemplates} updateContent={updateContent} />
                <div className="mt-[15px] flex gap-1.5">
                  <Switch size="small" checked={modelTemplate.showDescription} onChange={onShowDescriptionChange} />
                  <div className="-mt-1">{t('showDescription')}</div>
                </div>
              </div>
            </div>
            <div className="w-full px-4 min-[576px]:w-1/2 min-[992px]:w-1/3">
              <div className={SETTINGS_CLASS_NAME}>
                <Text strong className="mb-[10px] block">
                  {t('transposition')}
                </Text>
                <Tooltip title={showTooltipText('transposition')}>
                  <div className="flex min-h-8 min-w-[140px] justify-[left] pb-[10px]">
                    <Button
                      aria-label="Move up"
                      variant="outline"
                      className="mx-1 w-fit"
                      onClick={() => onArrowButtonClick('up')}
                    >
                      <IconArrowUp />
                    </Button>
                    <Button
                      aria-label="Move down"
                      variant="outline"
                      className="mx-1 w-fit"
                      onClick={() => onArrowButtonClick('down')}
                    >
                      <IconArrowDown />
                    </Button>
                  </div>
                </Tooltip>
                <Radio.Group onChange={onRadioChange} value={modelTemplate.radioValue}>
                  <div className="inline-flex flex-col gap-2">
                    <Radio value={0}>{t('os')}</Radio>
                    <Radio value={1}>{t('ms')}</Radio>
                    <Radio value={2}>{t('us')}</Radio>
                  </div>
                </Radio.Group>
              </div>
            </div>
            <div className="w-full px-4 min-[576px]:w-1/2 min-[992px]:w-1/3">
              <div className={SETTINGS_CLASS_NAME}>
                <Text strong className="mb-[15px] block">
                  {t('ve')}
                </Text>
                <div className="min-h-[26px]">{t('dragAndDrop')}</div>
                <VoiceSwitch modelIndex={index} modelTemplates={modelTemplates} updateContent={updateContent} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <ModelDescription modelIndex={index} modelTemplates={modelTemplates} updateContent={updateContent} />
    </div>
  );
}
