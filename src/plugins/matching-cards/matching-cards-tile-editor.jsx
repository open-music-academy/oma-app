import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import UrlInput from '../../components/url-input.tsx';
import { analyzeMediaUrl } from '../../utils/media-utils.js';
import MarkdownInput from '../../components/markdown-input.tsx';
import { RESOURCE_TYPE } from '../../domain/constants.js';
import MediaRangeSelector from '../../components/media-player/media-range-selector.jsx';
import MediaRangeReadonlyInput from '../../components/media-player/media-range-readonly-input.jsx';
import { FormItem } from '../../components/form.tsx';
import { inputAndButtonClassName } from '../../components/utility-classes.ts';

const DEFAULT_MATCHING_CARDS_TILE_EDITOR_PLAYBACK_RANGE = [0, 1];

function MatchingCardsTileEditor({
  text = '',
  sourceUrl = '',
  playbackRange = DEFAULT_MATCHING_CARDS_TILE_EDITOR_PLAYBACK_RANGE,
  onTextChange,
  onSourceUrlChange,
  onPlaybackRangeChange
}) {
  const { t } = useTranslation('matchingCards');

  const { resourceType } = sourceUrl ? analyzeMediaUrl(sourceUrl) : { resourceType: RESOURCE_TYPE.none };
  const isMediaSourceType = resourceType === RESOURCE_TYPE.audio || resourceType === RESOURCE_TYPE.video;

  return (
    <div className="MatchingCardsTileEditor">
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
            <MediaRangeSelector sourceUrl={sourceUrl} range={playbackRange} onRangeChange={onPlaybackRangeChange} />
          </div>
        </FormItem>
      )}
    </div>
  );
}

MatchingCardsTileEditor.propTypes = {
  text: PropTypes.string,
  sourceUrl: PropTypes.string,
  playbackRange: PropTypes.arrayOf(PropTypes.number),
  onTextChange: PropTypes.func.isRequired,
  onSourceUrlChange: PropTypes.func.isRequired,
  onPlaybackRangeChange: PropTypes.func.isRequired
};

export default MatchingCardsTileEditor;
