import React from 'react';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import UrlInput from '../../components/url-input.tsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.jsx';
import MediaVolumeSlider from '../../components/media-player/media-volume-slider.tsx';
import MediaRangeSelector from '../../components/media-player/media-range-selector.tsx';
import MediaRangeReadonlyInput from '../../components/media-player/media-range-readonly-input.jsx';
import { Form, FormItem } from '../../components/form.tsx';
import { inputAndButtonClassName } from '../../components/utility-classes.ts';

function AudioEditor({ content, onContentChanged }) {
  const { t } = useTranslation('audio');
  const { sourceUrl, playbackRange, copyrightNotice, initialVolume, width } = content;

  const changeContent = newContentValues => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleSourceUrlChange = value => {
    changeContent({ sourceUrl: value, playbackRange: [0, 1] });
  };

  const handlePlaybackRangeChange = newValue => {
    changeContent({ playbackRange: newValue });
  };

  const handleCopyrightNoticeChange = newValue => {
    changeContent({ copyrightNotice: newValue });
  };

  const handleInitialVolumeChange = newValue => {
    changeContent({ initialVolume: newValue });
  };

  const handleWidthChanged = newValue => {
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
            <MediaRangeSelector sourceUrl={sourceUrl} range={playbackRange} onRangeChange={handlePlaybackRangeChange} />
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

AudioEditor.propTypes = {
  ...sectionEditorProps
};

export default AudioEditor;
