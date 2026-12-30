import React from 'react';
import { Radio } from '../../components/radio.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import UrlInput from '../../components/url-input.tsx';
import { ensureIsExcluded } from '../../utils/array-utils.js';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import MediaVolumeSlider from '../../components/media-player/media-volume-slider.tsx';
import MediaRangeSelector from '../../components/media-player/media-range-selector.tsx';
import { MEDIA_ASPECT_RATIO, SOURCE_TYPE } from '../../domain/constants.ts';
import MediaRangeReadonlyInput from '../../components/media-player/media-range-readonly-input.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import { inputAndButtonClassName } from '../../components/utility-classes.ts';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { VideoContent } from './video-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { MediaRange } from '../../components/media-player/media-range-selector.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

function VideoEditor({ content, onContentChanged }: SectionEditorProps<VideoContent>) {
  const { t } = useTranslation('video');

  const { sourceUrl, playbackRange, aspectRatio, posterImage, copyrightNotice, width, initialVolume } = content;

  const changeContent = (newContentValues: Partial<VideoContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleSourceUrlChange = (value: string) => {
    changeContent({ sourceUrl: value, playbackRange: [0, 1] });
  };

  const handlePlaybackRangeChange = (newRange: MediaRange) => {
    changeContent({ playbackRange: newRange });
  };

  const handlePosterImageSourceUrlChange = (url: string) => {
    changeContent({ posterImage: { sourceUrl: url } });
  };

  const handleAspectRatioChange = (event: RadioChangeEvent<VideoContent['aspectRatio']>) => {
    changeContent({ aspectRatio: event.target.value });
  };

  const handleCopyrightNoticeChange = (newValue: string) => {
    changeContent({ copyrightNotice: newValue });
  };

  const handleWidthChange = (newValue: number) => {
    changeContent({ width: newValue });
  };

  const handleInitialVolumeChange = (newValue: number) => {
    changeContent({ initialVolume: newValue });
  };

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem label={t('common:url')} columns="editor">
          <UrlInput value={sourceUrl} onChange={handleSourceUrlChange} />
        </FormItem>
        <FormItem label={t('common:playbackRange')} columns="editor">
          <div className={inputAndButtonClassName}>
            <MediaRangeReadonlyInput sourceUrl={sourceUrl} playbackRange={playbackRange} />
            <MediaRangeSelector
              sourceUrl={sourceUrl}
              range={playbackRange as MediaRange}
              onRangeChange={handlePlaybackRangeChange}
            />
          </div>
        </FormItem>
        <FormItem label={t('common:aspectRatio')} columns="editor">
          <RadioGroup
            defaultValue={MEDIA_ASPECT_RATIO.sixteenToNine}
            value={aspectRatio}
            onChange={handleAspectRatioChange}
          >
            {Object.values(MEDIA_ASPECT_RATIO).map(ratio => (
              <RadioButton key={ratio} value={ratio}>
                {ratio}
              </RadioButton>
            ))}
          </RadioGroup>
        </FormItem>
        <FormItem label={t('common:posterImageUrl')} columns="editor">
          <UrlInput
            value={posterImage.sourceUrl}
            onChange={handlePosterImageSourceUrlChange}
            allowedSourceTypes={ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube)}
          />
        </FormItem>
        <FormItem label={t('common:copyrightNotice')} columns="editor">
          <CopyrightNoticeEditor value={copyrightNotice} sourceUrl={sourceUrl} onChange={handleCopyrightNoticeChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
        <FormItem label={t('common:initialVolume')} columns="editor">
          <MediaVolumeSlider
            value={initialVolume}
            useValueLabel
            useButton={false}
            showIOSWarning
            onChange={handleInitialVolumeChange}
          />
        </FormItem>
      </Form>
    </div>
  );
}

export default VideoEditor;
