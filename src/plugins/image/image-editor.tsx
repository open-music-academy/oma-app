import Info from '../../components/info.tsx';
import RegionSelector from '../../components/region-selector.tsx';
import { useTranslation } from 'react-i18next';
import { Radio } from '../../components/radio.tsx';
import { InputNumber } from '../../components/input-number.tsx';
import UrlInput from '../../components/url-input.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import { ensureIsExcluded } from '../../utils/array-utils.ts';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.ts';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import { EFFECT_TYPE, HOVER_OR_REVEAL_ACTION, ORIENTATION } from './constants.ts';
import {
  createDefaultClipEffect,
  createDefaultHoverEffect,
  createDefaultRevealEffect,
  createInitialClipEffect,
  createInitialRevealEffect
} from './image-utils.ts';
import { Form, FormItem } from '../../components/form.tsx';
import { panelClassName } from '../../components/utility-classes.ts';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { ImageContent } from './image-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { Region } from '../../components/region-selector.tsx';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

const resetRevealEffect = (effectType: ImageContent['effectType']) => {
  return effectType === EFFECT_TYPE.reveal ? createInitialRevealEffect() : createDefaultRevealEffect();
};

const resetClipEffect = (effectType: ImageContent['effectType']) => {
  return effectType === EFFECT_TYPE.clip ? createInitialClipEffect() : createDefaultClipEffect();
};

function ImageEditor({ content, onContentChanged }: SectionEditorProps<ImageContent>) {
  const { t } = useTranslation('image');
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const [currentImageSource, setCurrentImageSource] = useState<string | null>(null);
  const [clipSizeInPx, setClipSizeInPx] = useState({ width: 0, height: 0 });

  const { sourceUrl, width, copyrightNotice, effectType, hoverEffect, revealEffect, clipEffect } = content;

  useEffect(() => {
    setCurrentImageSource(getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl }));
  }, [clientConfig, sourceUrl]);

  const updateClipEffectState = useCallback(() => {
    if (effectType !== EFFECT_TYPE.clip) {
      return;
    }

    if (!currentImageSource) {
      setClipSizeInPx({ width: 0, height: 0 });
      return;
    }

    const img = document.getElementById('clipEffectImage') as HTMLImageElement | null;
    if (!img) {
      return;
    }

    const clipWidth = Math.round(img.naturalWidth * (clipEffect.region.width / 100));
    const clipHeight = Math.round(img.naturalHeight * (clipEffect.region.height / 100));

    setClipSizeInPx({ width: clipWidth, height: clipHeight });
  }, [currentImageSource, effectType, clipEffect]);

  useEffect(() => {
    updateClipEffectState();
  }, [updateClipEffectState, clipEffect.region]);

  const changeContent = (newContentValues: Partial<ImageContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleSourceUrlChange = (value: string) => {
    changeContent({ sourceUrl: value, clipEffect: resetClipEffect(effectType) });
  };

  const handleCopyrightNoticeChange = (value: string) => {
    changeContent({ copyrightNotice: value });
  };

  const handleWidthChange = (value: number) => {
    changeContent({ width: value });
  };

  const handleEffectTypeChange = (event: RadioChangeEvent<ImageContent['effectType']>) => {
    const { value } = event.target;
    changeContent({
      effectType: value,
      hoverEffect: createDefaultHoverEffect(),
      revealEffect: resetRevealEffect(value),
      clipEffect: resetClipEffect(value)
    });
  };

  const handleHoverEffectSourceUrlChange = (value: string) => {
    const newHoverEffect = { ...hoverEffect, sourceUrl: value };
    changeContent({ hoverEffect: newHoverEffect });
  };

  const handleHoverEffectCopyrightNoticeChange = (value: string) => {
    const newHoverEffect = { ...hoverEffect, copyrightNotice: value };
    changeContent({ hoverEffect: newHoverEffect });
  };

  const handleHoverEffectHoverActionChange = (event: RadioChangeEvent<ImageContent['hoverEffect']['hoverAction']>) => {
    const { value } = event.target;
    const newHoverEffect = { ...hoverEffect, hoverAction: value };
    changeContent({ hoverEffect: newHoverEffect });
  };

  const handleRevealEffectSourceUrlChange = (value: string) => {
    const newRevealEffect = { ...revealEffect, sourceUrl: value };
    changeContent({ revealEffect: newRevealEffect });
  };

  const handleRevealEffectCopyrightNoticeChange = (value: string) => {
    const newRevealEffect = { ...revealEffect, copyrightNotice: value };
    changeContent({ revealEffect: newRevealEffect });
  };

  const handleRevealEffectRevealActionChange = (
    event: RadioChangeEvent<ImageContent['revealEffect']['revealAction']>
  ) => {
    const { value } = event.target;
    const newRevealEffect = { ...revealEffect, revealAction: value };
    changeContent({ revealEffect: newRevealEffect });
  };

  const handleRevealEffectStartPositionChange = (newPosition: number | null) => {
    const newRevealEffect = { ...revealEffect, startPosition: Math.max(0, Math.min(100, newPosition ?? 0)) };
    changeContent({ revealEffect: newRevealEffect });
  };

  const handleRevealEffectOrientationChange = (
    event: RadioChangeEvent<ImageContent['revealEffect']['orientation']>
  ) => {
    const { value } = event.target;
    const newRevealEffect = { ...revealEffect, orientation: value };
    changeContent({ revealEffect: newRevealEffect });
  };

  const handleClipEffectImageLoad = () => updateClipEffectState();

  const handleClipRegionChanged = (region: Region) => {
    const newClipEffect = {
      region: {
        x: Math.round(region.x),
        y: Math.round(region.y),
        width: Math.round(region.width),
        height: Math.round(region.height)
      }
    };
    changeContent({ clipEffect: newClipEffect });
  };

  const renderCopyrightNoticeInput = (
    value: string,
    sourceUrlValue: string,
    onChangeHandler: (value: string) => void
  ) => (
    <FormItem label={t('common:copyrightNotice')} columns="editor">
      <CopyrightNoticeEditor value={value} sourceUrl={sourceUrlValue} onChange={onChangeHandler} />
    </FormItem>
  );

  const allowedSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);

  return (
    <div className="grid h-full grid-cols-[100%] grid-rows-[1fr_auto] p-1">
      <Form layout="horizontal" labelAlign="left">
        <FormItem columns="editor" label={t('common:url')}>
          <UrlInput value={sourceUrl} allowedSourceTypes={allowedSourceTypes} onChange={handleSourceUrlChange} />
        </FormItem>
        {renderCopyrightNoticeInput(copyrightNotice, sourceUrl, handleCopyrightNoticeChange)}

        <FormItem label={t('effectTypeLabel')} columns="editor">
          <RadioGroup value={effectType} onChange={handleEffectTypeChange}>
            <RadioButton value={EFFECT_TYPE.none}>{t('noneOption')}</RadioButton>
            <RadioButton value={EFFECT_TYPE.hover}>{t('hoverOption')}</RadioButton>
            <RadioButton value={EFFECT_TYPE.reveal}>{t('revealOption')}</RadioButton>
            <RadioButton value={EFFECT_TYPE.clip}>{t('clipOption')}</RadioButton>
          </RadioGroup>
        </FormItem>

        {effectType !== EFFECT_TYPE.none && (
          <div className={panelClassName}>
            {effectType === EFFECT_TYPE.hover && (
              <Fragment>
                <FormItem columns="editor" label={t('common:url')}>
                  <UrlInput
                    value={hoverEffect.sourceUrl}
                    allowedSourceTypes={allowedSourceTypes}
                    onChange={handleHoverEffectSourceUrlChange}
                  />
                </FormItem>
                {renderCopyrightNoticeInput(
                  hoverEffect.copyrightNotice,
                  hoverEffect.sourceUrl,
                  handleHoverEffectCopyrightNoticeChange
                )}
                <FormItem label={t('hoverActionLabel')} columns="editor">
                  <RadioGroup value={hoverEffect.hoverAction} onChange={handleHoverEffectHoverActionChange}>
                    <RadioButton value={HOVER_OR_REVEAL_ACTION.switch}>
                      {t('hoverOrRevealActionOptionSwitch')}
                    </RadioButton>
                    <RadioButton value={HOVER_OR_REVEAL_ACTION.overlay}>
                      {t('hoverOrRevealActionOptionOverlay')}
                    </RadioButton>
                  </RadioGroup>
                </FormItem>
              </Fragment>
            )}

            {effectType === EFFECT_TYPE.reveal && (
              <Fragment>
                <FormItem columns="editor" label={t('common:url')}>
                  <UrlInput
                    value={revealEffect.sourceUrl}
                    allowedSourceTypes={allowedSourceTypes}
                    onChange={handleRevealEffectSourceUrlChange}
                  />
                </FormItem>
                {renderCopyrightNoticeInput(
                  revealEffect.copyrightNotice,
                  revealEffect.sourceUrl,
                  handleRevealEffectCopyrightNoticeChange
                )}
                <FormItem label={t('revealActionLabel')} columns="editor">
                  <RadioGroup value={revealEffect.revealAction} onChange={handleRevealEffectRevealActionChange}>
                    <RadioButton value={HOVER_OR_REVEAL_ACTION.switch}>
                      {t('hoverOrRevealActionOptionSwitch')}
                    </RadioButton>
                    <RadioButton value={HOVER_OR_REVEAL_ACTION.overlay}>
                      {t('hoverOrRevealActionOptionOverlay')}
                    </RadioButton>
                  </RadioGroup>
                </FormItem>
                <FormItem label={t('startPosition')} columns="editor">
                  <InputNumber
                    defaultValue={revealEffect.startPosition}
                    min={0}
                    max={100}
                    formatter={value => `${value}%`}
                    parser={value => value.replace('%', '')}
                    onChange={handleRevealEffectStartPositionChange}
                  />
                </FormItem>
                <FormItem label={t('orientationLabel')} columns="editor">
                  <RadioGroup value={revealEffect.orientation} onChange={handleRevealEffectOrientationChange}>
                    <RadioButton value={ORIENTATION.horizontal}>{t('orientationOptionHorizontal')}</RadioButton>
                    <RadioButton value={ORIENTATION.vertical}>{t('orientationOptionVertical')}</RadioButton>
                  </RadioGroup>
                </FormItem>
              </Fragment>
            )}

            {effectType === EFFECT_TYPE.clip && (
              <div className="flex flex-col items-center">
                {!!currentImageSource && (
                  <Fragment>
                    <div className="pb-content">{t('clipEffectHint')}</div>
                    <RegionSelector region={clipEffect.region} onChange={handleClipRegionChanged}>
                      <img
                        src={currentImageSource}
                        className="w-full"
                        id="clipEffectImage"
                        onLoad={handleClipEffectImageLoad}
                      />
                    </RegionSelector>
                  </Fragment>
                )}
                <div className="grid auto-cols-max grid-flow-col items-center gap-5 pt-content">
                  <div>
                    {t('clippedWidth')}: {`${clipSizeInPx.width} px`}
                  </div>
                  <div>
                    {t('clippedHeight')}: {`${clipSizeInPx.height} px`}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <FormItem
          className="mt-5"
          label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>}
          columns="editor"
        >
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

export default ImageEditor;
