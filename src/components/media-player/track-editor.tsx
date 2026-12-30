import { Input } from '../input.tsx';
import UrlInput from '../url-input.tsx';
import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import MediaRangeSelector from './media-range-selector.tsx';
import CopyrightNoticeEditor from '../copyright-notice-editor.tsx';
import MediaRangeReadonlyInput from './media-range-readonly-input.tsx';
import { FormItem } from '../form.tsx';
import { inputAndButtonClassName } from '../utility-classes.ts';
import type { ChangeEvent } from 'react';
import type { MediaRange } from './media-range-selector.tsx';

// The form items for one track of a player's content: name, address, playback range and copyright notice

type TrackContent = {
  name?: string;
  sourceUrl: string;
  playbackRange: number[];
  copyrightNotice: string;
};

type TrackEditorProps<Content extends TrackContent> = {
  content: Content;
  onContentChange: (content: Content) => void;
  useName?: boolean;
  usePlaybackRange?: boolean;
};

function TrackEditor<Content extends TrackContent>({
  content,
  onContentChange,
  useName = true,
  usePlaybackRange = true
}: TrackEditorProps<Content>) {
  const { t } = useTranslation('trackEditor');

  const { name, sourceUrl, playbackRange, copyrightNotice } = content;

  const changeContent = (newContentValues: Partial<TrackContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChange(newContent);
  };

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    changeContent({ name: event.target.value });
  };

  const handleSourceUrlChange = (value: string) => {
    const newContent = { sourceUrl: value, playbackRange: [0, 1] };

    changeContent(newContent);
  };

  const handlePlaybackRangeChange = (newRange: MediaRange) => {
    changeContent({ playbackRange: newRange });
  };

  const handleCopyrightNoticeChanged = (newCopyrightNotice: string) => {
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
            <MediaRangeSelector
              sourceUrl={sourceUrl}
              range={playbackRange as MediaRange}
              onRangeChange={handlePlaybackRangeChange}
            />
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

export default TrackEditor;
