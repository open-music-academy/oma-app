import React from 'react';
import { useTranslation } from 'react-i18next';
import UrlInput from '../../components/url-input.tsx';
import { analyzeMediaUrl } from '../../utils/media-utils.js';
import MarkdownInput from '../../components/markdown-input.tsx';
import { RESOURCE_TYPE } from '../../domain/constants.ts';
import MediaRangeSelector from '../../components/media-player/media-range-selector.tsx';
import MediaRangeReadonlyInput from '../../components/media-player/media-range-readonly-input.tsx';
import { FormItem } from '../../components/form.tsx';
import { inputAndButtonClassName } from '../../components/utility-classes.ts';
import type { ChangeEvent } from 'react';

const DEFAULT_MATCHING_CARDS_TILE_EDITOR_PLAYBACK_RANGE = [0, 1];

export type FieldChangeEvent = ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

type MatchingCardsTileEditorProps = {
  text?: string;
  sourceUrl?: string;
  playbackRange?: number[];
  onTextChange: (event: FieldChangeEvent) => void;
  onSourceUrlChange: (url: string) => void;
  onPlaybackRangeChange: (range: number[]) => void;
};

function MatchingCardsTileEditor({
  text = '',
  sourceUrl = '',
  playbackRange = DEFAULT_MATCHING_CARDS_TILE_EDITOR_PLAYBACK_RANGE,
  onTextChange,
  onSourceUrlChange,
  onPlaybackRangeChange
}: MatchingCardsTileEditorProps) {
  const { t } = useTranslation('matchingCards');

  const { resourceType } = sourceUrl ? analyzeMediaUrl(sourceUrl) : { resourceType: RESOURCE_TYPE.none };
  const isMediaSourceType = resourceType === RESOURCE_TYPE.audio || resourceType === RESOURCE_TYPE.video;

  return (
    <div>
      <FormItem label={t('common:text')} columns="editor">
        <MarkdownInput value={text} onChange={onTextChange} />
      </FormItem>
      <FormItem label={t('url')} columns="editor">
        <UrlInput value={sourceUrl} onChange={onSourceUrlChange} />
      </FormItem>
      {!!isMediaSourceType && (
        <FormItem label={t('common:playbackRange')} columns="editor">
          <div className={inputAndButtonClassName}>
            <MediaRangeReadonlyInput sourceUrl={sourceUrl} playbackRange={playbackRange} />
            <MediaRangeSelector
              sourceUrl={sourceUrl}
              range={playbackRange as [number, number]}
              onRangeChange={onPlaybackRangeChange}
            />
          </div>
        </FormItem>
      )}
    </div>
  );
}

export default MatchingCardsTileEditor;
