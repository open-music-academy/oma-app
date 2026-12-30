import React from 'react';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import UrlInput from '../../components/url-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import MediaVolumeSlider from '../../components/media-player/media-volume-slider.tsx';
import MediaRangeSelector from '../../components/media-player/media-range-selector.tsx';
import MediaRangeReadonlyInput from '../../components/media-player/media-range-readonly-input.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import { inputAndButtonClassName } from '../../components/utility-classes.ts';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { AudioContent } from './audio-info.tsx';
import type { MediaRange } from '../../components/media-player/media-range-selector.tsx';

function AudioEditor({ content, onContentChanged }: SectionEditorProps<AudioContent>) {
  const { t } = useTranslation('audio');
  const { sourceUrl, playbackRange, copyrightNotice, initialVolume, width } = content;

  const changeContent = (newContentValues: Partial<AudioContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleSourceUrlChange = (value: string) => {
    changeContent({ sourceUrl: value, playbackRange: [0, 1] });
  };

  const handlePlaybackRangeChange = (newValue: MediaRange) => {
    changeContent({ playbackRange: newValue });
  };

  const handleCopyrightNoticeChange = (newValue: string) => {
    changeContent({ copyrightNotice: newValue });
  };

  const handleInitialVolumeChange = (newValue: number) => {
    changeContent({ initialVolume: newValue });
  };

  const handleWidthChanged = (newValue: number) => {
    changeContent({ width: newValue });
  };

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem columns="editor" label={t('common:url')}>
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
        <FormItem label={t('common:copyrightNotice')} columns="editor">
          <CopyrightNoticeEditor value={copyrightNotice} sourceUrl={sourceUrl} onChange={handleCopyrightNoticeChange} />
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
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChanged} />
        </FormItem>
      </Form>
    </div>
  );
}

export default AudioEditor;
