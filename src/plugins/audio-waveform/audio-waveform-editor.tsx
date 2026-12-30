import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import Info from '../../components/info.tsx';
import { DISPLAY_MODE } from './constants.ts';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useState } from 'react';
import UrlInput from '../../components/url-input.tsx';
import StepSlider from '../../components/step-slider.tsx';
import ColorPicker from '../../components/color-picker.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getPortableUrl } from '../../utils/source-utils.ts';
import { ensureIsExcluded } from '../../utils/array-utils.js';
import { useService } from '../../components/container-context.js';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { usePercentageFormat } from '../../components/locale-context.jsx';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import { getDefaultInteractivityConfig } from './audio-waveform-utils.ts';
import AudioWaveformGeneratorDialog from './audio-waveform-generator-dialog.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { AudioWaveformContent } from './audio-waveform-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

function AudioWaveformEditor({ content, onContentChanged }: SectionEditorProps<AudioWaveformContent>) {
  const { t } = useTranslation('audioWaveform');
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const formatPercentage: (value: number) => string = usePercentageFormat();

  const [isWaveformGeneratorDialogOpen, setIsWaveformGeneratorDialogOpen] = useState(false);

  const { sourceUrl, width, displayMode, interactivityConfig } = content;
  const { penColor, baselineColor, backgroundColor, opacityWhenResolved } = interactivityConfig;

  const changeContent = (newContentValues: Partial<AudioWaveformContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleSourceUrlChange = (value: string) => {
    changeContent({ sourceUrl: value });
  };

  const handleGenerateWaveform = () => {
    setIsWaveformGeneratorDialogOpen(true);
  };

  const handleWaveformGeneratorDialogSelect = (selectedUrl: string) => {
    setIsWaveformGeneratorDialogOpen(false);
    changeContent({ sourceUrl: getPortableUrl({ url: selectedUrl, cdnRootUrl: clientConfig.cdnRootUrl }) });
  };

  const handleWaveformGeneratorDialogCancel = () => {
    setIsWaveformGeneratorDialogOpen(false);
  };

  const handleWidthChange = (value: number) => {
    changeContent({ width: value });
  };

  const handleDisplayModeChange = (event: RadioChangeEvent<AudioWaveformContent['displayMode']>) => {
    changeContent({ displayMode: event.target.value, interactivityConfig: getDefaultInteractivityConfig() });
  };

  const handlePenColorChange = (color: string) => {
    changeContent({ interactivityConfig: { ...interactivityConfig, penColor: color } });
  };

  const handleBaselineColorChange = (color: string) => {
    changeContent({ interactivityConfig: { ...interactivityConfig, baselineColor: color } });
  };

  const handleBackgroundColorChange = (color: string) => {
    changeContent({ interactivityConfig: { ...interactivityConfig, backgroundColor: color } });
  };

  const handleOpacityWhenResolvedChange = (value: number) => {
    changeContent({ interactivityConfig: { ...interactivityConfig, opacityWhenResolved: value } });
  };

  const allowedSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem columns="editor" label={<Info tooltip={t('createImageLabelInfo')}>{t('common:create')}</Info>}>
          <Button onClick={handleGenerateWaveform}>{t('createImageButton')}</Button>
        </FormItem>

        <FormItem columns="editor" label={t('common:imageUrl')}>
          <UrlInput value={sourceUrl} onChange={handleSourceUrlChange} allowedSourceTypes={allowedSourceTypes} />
        </FormItem>

        <FormItem columns="editor" label={<Info tooltip={t('displayModeInfo')}>{t('common:displayMode')}</Info>}>
          <RadioGroup value={displayMode} onChange={handleDisplayModeChange}>
            <RadioButton value={DISPLAY_MODE.static}>{t('displayMode_static')}</RadioButton>
            <RadioButton value={DISPLAY_MODE.interactive}>{t('displayMode_interactive')}</RadioButton>
          </RadioGroup>
        </FormItem>

        {displayMode === DISPLAY_MODE.interactive && (
          <Fragment>
            <FormItem label={t('penColor')} columns="editor">
              <ColorPicker color={penColor} onChange={handlePenColorChange} />
            </FormItem>
            <FormItem label={t('baselineColor')} columns="editor">
              <ColorPicker color={baselineColor} onChange={handleBaselineColorChange} />
            </FormItem>
            <FormItem label={t('backgroundColor')} columns="editor">
              <ColorPicker color={backgroundColor} onChange={handleBackgroundColorChange} />
            </FormItem>
            <FormItem
              columns="editor"
              label={<Info tooltip={t('opacityWhenResolvedInfo')}>{t('opacityWhenResolved')}</Info>}
            >
              <StepSlider
                min={0}
                max={1}
                step={0.01}
                labelsStep={0.25}
                value={opacityWhenResolved}
                formatter={formatPercentage}
                onChange={handleOpacityWhenResolvedChange}
              />
            </FormItem>
          </Fragment>
        )}

        <FormItem columns="editor" label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>}>
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
      <AudioWaveformGeneratorDialog
        isOpen={isWaveformGeneratorDialogOpen}
        onSelect={handleWaveformGeneratorDialogSelect}
        onCancel={handleWaveformGeneratorDialogCancel}
      />
    </div>
  );
}

export default AudioWaveformEditor;
