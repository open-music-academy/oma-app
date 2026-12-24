import { Input } from '../input.tsx';
import PropTypes from 'prop-types';
import UrlInput from '../url-input.tsx';
import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import MediaRangeSelector from './media-range-selector.jsx';
import CopyrightNoticeEditor from '../copyright-notice-editor.jsx';
import MediaRangeReadonlyInput from './media-range-readonly-input.jsx';
import { FormItem } from '../form.tsx';
import { inputAndButtonClassName } from '../utility-classes.ts';

function TrackEditor({ content, onContentChange, useName = true, usePlaybackRange = true }) {
  const { t } = useTranslation('trackEditor');

  const { name, sourceUrl, playbackRange, copyrightNotice } = content;

  const changeContent = newContentValues => {
    const newContent = { ...content, ...newContentValues };
    onContentChange(newContent);
  };

  const handleNameChange = event => {
    changeContent({ name: event.target.value });
  };

  const handleSourceUrlChange = value => {
    const newContent = { sourceUrl: value, playbackRange: [0, 1] };

    changeContent(newContent);
  };

  const handlePlaybackRangeChange = newRange => {
    changeContent({ playbackRange: newRange });
  };

  const handleCopyrightNoticeChanged = newCopyrightNotice => {
    changeContent({ copyrightNotice: newCopyrightNotice });
  };

  return (
    <Fragment>
      {!!useName && (
        <FormItem label={t('common:name')} columns="editor">
          <Input value={name} onChange={handleNameChange} />
        </FormItem>
      )}
      <FormItem columns="editor" label={t('common:url')}>
        <UrlInput value={sourceUrl} onChange={handleSourceUrlChange} />
      </FormItem>
      {!!usePlaybackRange && (
        <FormItem label={t('common:playbackRange')} columns="editor">
          <div className={inputAndButtonClassName}>
            <MediaRangeReadonlyInput sourceUrl={sourceUrl} playbackRange={playbackRange} />
            <MediaRangeSelector sourceUrl={sourceUrl} range={playbackRange} onRangeChange={handlePlaybackRangeChange} />
          </div>
        </FormItem>
      )}
      <FormItem label={t('common:copyrightNotice')} columns="editor">
        <CopyrightNoticeEditor
          value={copyrightNotice}
          sourceUrl={sourceUrl}
          debounced
          onChange={handleCopyrightNoticeChanged}
        />
      </FormItem>
    </Fragment>
  );
}

TrackEditor.propTypes = {
  content: PropTypes.shape({
    name: PropTypes.string,
    sourceUrl: PropTypes.string,
    playbackRange: PropTypes.arrayOf(PropTypes.number),
    copyrightNotice: PropTypes.string
  }).isRequired,
  onContentChange: PropTypes.func.isRequired,
  useName: PropTypes.bool,
  usePlaybackRange: PropTypes.bool
};

export default TrackEditor;
