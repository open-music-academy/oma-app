import React from 'react';
import PropTypes from 'prop-types';
import AbcSnippet from './abc-snippet.jsx';
import VoiceSwitch from './voice-switch.jsx';
import { useTranslation } from 'react-i18next';
import ModelProvider from '../model-provider.js';
import ModelProperties from './model-properties.jsx';
import ModelDescription from './model-description.jsx';
import ModelComposition from '../model-composition.js';
import cloneDeep from '../../../utils/clone-deep.js';
import { IconArrowUp, IconArrowDown } from '../../../components/icons/icons.tsx';
import { Paragraph, Text } from '../../../components/typography.tsx';
import { Select } from '../../../components/select.tsx';
import { Radio } from '../../../components/radio.tsx';
import { Switch } from '../../../components/switch.tsx';

import { Tooltip } from '../../../components/tooltip.tsx';

import { Button } from '../../../components/ui/button.tsx';

export default function ModelRenderFactory({ index = 0, content = null, updateContent = null }) {
  const { modelTemplates } = content;
  const modelTemplate = modelTemplates[index];
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');

  const changeModelTemplateKey = e => {
    modelTemplates[index].modelKey = e;
    updateContent({ modelTemplates });
  };

  const onArrowButtonClick = direction => {
    const voice = modelTemplates[index].radioValue;
    if (direction === 'up') {
      modelTemplates[index].transposeValues[voice] += 1;
    } else {
      modelTemplates[index].transposeValues[voice] -= 1;
    }
    updateContent({ modelTemplates });
  };

  const onRadioChange = e => {
    modelTemplates[index].radioValue = e.target.value;
    updateContent({ modelTemplates });
  };

  const onShowDescriptionChange = e => {
    modelTemplates[index].showDescription = e;
    updateContent({ modelTemplates });
  };

  const getPlayableAbcVoices = () => {
    const voiceModel = ModelProvider.getModel(modelTemplate.name);
    const modelVoices = voiceModel.getVoices(modelTemplate);
    return ModelComposition.getModelAbcOutput('C', 'C|', '1/4', 120, [modelVoices]);
  };

  const showTooltipText = text => {
    switch (text) {
      case 'transposition':
        return `${t('transpositionToolTip')}`;
      default:
        return '';
    }
  };

  return (
    <div>
      <div className="container" key={index}>
        <div className="right">
          <div>
            <Paragraph
              className="svg-color"
              copyable={{ text: getPlayableAbcVoices(), tooltips: [t('abcCopyTtBefore'), t('abcCopyTtAfter')] }}
            >
              {t('abcCopy')}
            </Paragraph>
          </div>
          <div>
            <AbcSnippet playableABC={getPlayableAbcVoices()} />
          </div>
        </div>
        <div className="left">
          <div className="-mx-4 flex flex-row flex-wrap">
            <div className="gutter-row w-full px-4 min-[576px]:w-1/2 min-[992px]:w-1/3">
              <div className="gutter-box">
                <Text strong style={{ display: 'block', marginBottom: '10px' }}>
                  {t('modelKey')}
                </Text>
                <Tooltip title={showTooltipText('selectKeyToolTip')}>
                  <span className="inline-flex">
                    <Select
                      style={{ minWidth: '100px' }}
                      value={modelTemplate.modelKey}
                      options={modelTemplate.availableKeys.map(modelKey => ({ value: modelKey, label: t(modelKey) }))}
                      onChange={e => changeModelTemplateKey(e, index)}
                    />
                  </span>
                </Tooltip>
                <ModelProperties
                  index={index}
                  modelTemplates={modelTemplates}
                  cloneDeep={cloneDeep}
                  updateContent={updateContent}
                />
                <div className="showDescritionSwitch">
                  <Switch size="small" checked={modelTemplate.showDescription} onChange={onShowDescriptionChange} />
                  <div className="marginCorrection-4">{t('showDescription')}</div>
                </div>
              </div>
            </div>
            <div className="gutter-row w-full px-4 min-[576px]:w-1/2 min-[992px]:w-1/3">
              <div className="gutter-box">
                <Text strong className="voiceChangeHeader">
                  {t('transposition')}
                </Text>
                <Tooltip title={showTooltipText('transposition')}>
                  <div className="buttons">
                    <Button
                      aria-label="Move up"
                      variant="outline"
                      className="button"
                      onClick={() => onArrowButtonClick('up', index)}
                    >
                      <IconArrowUp />
                    </Button>
                    <Button
                      aria-label="Move down"
                      variant="outline"
                      className="button"
                      onClick={() => onArrowButtonClick('down', index)}
                    >
                      <IconArrowDown />
                    </Button>
                  </div>
                </Tooltip>
                <Radio.Group onChange={e => onRadioChange(e, index)} value={modelTemplate.radioValue}>
                  <div className="inline-flex flex-col gap-2">
                    <Radio value={0}>{t('os')}</Radio>
                    <Radio value={1}>{t('ms')}</Radio>
                    <Radio value={2}>{t('us')}</Radio>
                  </div>
                </Radio.Group>
              </div>
            </div>
            <div className="gutter-row w-full px-4 min-[576px]:w-1/2 min-[992px]:w-1/3">
              <div className="gutter-box">
                <Text strong className="voiceSwitchHeader">
                  {t('ve')}
                </Text>
                <div className="dadLabel">{t('dragAndDrop')}</div>
                <VoiceSwitch
                  style={{ margin: '16px 0' }}
                  modelIndex={index}
                  modelTemplates={modelTemplates}
                  updateContent={updateContent}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <ModelDescription modelIndex={index} modelTemplates={modelTemplates} updateContent={updateContent} />
    </div>
  );
}

ModelRenderFactory.propTypes = {
  index: PropTypes.number,
  content: PropTypes.object,
  updateContent: PropTypes.func
};
