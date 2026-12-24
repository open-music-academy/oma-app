import { Tooltip } from '../../components/tooltip.tsx';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import Markdown from '../../components/markdown.tsx';
import React, { Fragment, useRef, useState } from 'react';
import ClientConfig from '../../bootstrap/client-config.js';
import { getContrastColor } from '../../ui/color-helper.js';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.js';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function MediaAnalysisDisplay({ content }) {
  const mediaPlayerRef = useRef(null);
  const { t } = useTranslation('mediaAnalysis');
  const clientConfig = useService(ClientConfig);

  const [isPlaying, setIsPlaying] = useState(false);
  const [viewingChapterIndex, setViewingChapterIndex] = useState(0);
  const [chapterIndexRequestedToView, setChapterIndexRequestedToView] = useState(-1);

  const [areTextsExpanded, setAreTextsExpanded] = useState(false);

  const { playbackRange, copyrightNotice, chapters, showVideo, aspectRatio, posterImage, width, initialVolume } =
    content;

  const sourceUrl = getAccessibleUrl({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const canRenderMediaPlayer = !!sourceUrl;

  const playerParts = chapters.map(chapter => ({ startPosition: chapter.startPosition }));

  const handlePlay = () => {
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleEnded = () => {
    setIsPlaying(false);
  };

  const handleChaptersTextsToggleClick = () => {
    setAreTextsExpanded(prevValue => !prevValue);
  };

  const handleChapterSegmentClick = chapterIndex => {
    setChapterIndexRequestedToView(chapterIndex);

    if (isPlaying) {
      mediaPlayerRef.current.seekToPart(chapterIndex);
    } else {
      mediaPlayerRef.current.play();
      setTimeout(() => mediaPlayerRef.current.seekToPart(chapterIndex), 0);
    }
  };

  const handlePlayingPartIndexChange = index => {
    if (chapterIndexRequestedToView >= 0) {
      // wait until parts border is crossed to desired part,
      // as sometimes previous part index triggers the event right before the desired part does as well
      if (chapterIndexRequestedToView === index) {
        setViewingChapterIndex(chapterIndexRequestedToView);
        setChapterIndexRequestedToView(-1);
      }
    } else if (index >= 0) {
      setViewingChapterIndex(index);
    }
  };

  const determineChapterSegmentWidthInPercentage = chapterIndex => {
    const startPosition = chapters[chapterIndex]?.startPosition || 0;
    const nextStartPosition = chapters[chapterIndex + 1]?.startPosition || 1;
    return (nextStartPosition - startPosition) * 100;
  };

  const renderChapterSegment = (chapter, index) => {
    const widthInPercentage = determineChapterSegmentWidthInPercentage(index);

    const title = (
      <div
        key={chapter.key}
        className={classNames(
          'MediaAnalysisDisplay-chapterSegment',
          'truncate px-[5px] text-center [border-left:1px_dotted_#FFFFFF] [border-right:1px_dotted_var(--oma-border-dark)] first-of-type:[border-left:none] last-of-type:[border-right:none]',
          canRenderMediaPlayer ? 'MediaAnalysisDisplay-chapterSegment--interactive cursor-pointer' : 'cursor-default'
        )}
        style={{
          width: `${widthInPercentage}%`,
          backgroundColor: `${chapter.color}`,
          color: `${getContrastColor(chapter.color)}`
        }}
        onClick={canRenderMediaPlayer ? () => handleChapterSegmentClick(index) : null}
      >
        {chapter.title}
      </div>
    );
    return canRenderMediaPlayer ? (
      <Tooltip key={chapter.key} title={t('startPlaybackFromHere')}>
        {title}
      </Tooltip>
    ) : (
      title
    );
  };

  const renderChapterPointerTop = (chapter, index) => {
    const widthInPercentage = determineChapterSegmentWidthInPercentage(index);

    return (
      <Tooltip key={chapter.key} title={t('chapterPointerTooltip')} placement="bottom">
        <div
          style={{ width: `${widthInPercentage}%` }}
          className={classNames('MediaAnalysisDisplay-chapterPointerTop', {
            'is-visible': index === viewingChapterIndex
          })}
          onClick={() => setViewingChapterIndex(index)}
        />
      </Tooltip>
    );
  };

  const renderChapterPointerBottom = (chapter, index) => {
    const widthInPercentage = determineChapterSegmentWidthInPercentage(index);

    return (
      <div
        key={chapter.key}
        style={{ width: `${widthInPercentage}%` }}
        className={classNames('MediaAnalysisDisplay-chapterPointerBottom', {
          'is-visible': index === viewingChapterIndex
        })}
      />
    );
  };

  const renderChapters = () => {
    return (
      <div className="MediaAnalysisDisplay-chapters relative mt-2.5 grid">
        <div className="MediaAnalysisDisplay-chapterSegments flex h-10 overflow-x-hidden leading-[40px]">
          {chapters.map(renderChapterSegment)}
        </div>

        {chapters.some(chapter => chapter.text) && (
          <Fragment>
            <div className="MediaAnalysisDisplay-chapterPointersTop flex h-[18px]">
              {chapters.map(renderChapterPointerTop)}
            </div>
            <div className="MediaAnalysisDisplay-viewedChapterInfoContainer flex flex-col overflow-hidden p-[5px] [border:1px_solid_var(--oma-border-light)]">
              <div className="MediaAnalysisDisplay-viewedChapterInfoContent grid overflow-hidden">
                {chapters.map((chapter, index) => (
                  <div
                    key={chapter.key}
                    className={classNames(
                      'MediaAnalysisDisplay-viewedChapterInfo',
                      'overflow-hidden [grid-column:1] [grid-row:1]',
                      index === viewingChapterIndex ? 'is-visible visible' : 'invisible'
                    )}
                  >
                    <div className="MediaAnalysisDisplay-viewedChapterInfoTitle mb-2.5 truncate text-center font-bold">
                      {chapter.title}
                    </div>
                    <Markdown
                      className={classNames('MediaAnalysisDisplay-viewedChapterInfoText', {
                        'is-expanded': areTextsExpanded
                      })}
                    >
                      {chapter.text}
                    </Markdown>
                  </div>
                ))}
              </div>
              <a
                onClick={handleChaptersTextsToggleClick}
                className="MediaAnalysisDisplay-viewedChapterInfoExpand m-[auto_0_0_auto] text-(length:--oma-font-size-sm) select-none"
              >
                {areTextsExpanded ? t('common:less') : t('common:more')}
              </a>
            </div>
            <div className="MediaAnalysisDisplay-chapterPointersBottom flex h-[9px]">
              {chapters.map(renderChapterPointerBottom)}
            </div>
          </Fragment>
        )}
      </div>
    );
  };

  const allowDownload = isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  return (
    <div className="MediaAnalysisDisplay">
      <div className={`MediaAnalysisDisplay-content ${contentWidthClassName(width || 100)} mx-auto my-0`}>
        {!!canRenderMediaPlayer && (
          <Fragment>
            <MediaPlayer
              allowDownload={allowDownload}
              allowFullscreen={showVideo}
              allowLoop
              allowMediaInfo
              allowPlaybackRate
              aspectRatio={aspectRatio}
              initialVolume={initialVolume}
              customUnderScreenContent={renderChapters()}
              mediaPlayerRef={mediaPlayerRef}
              posterImageUrl={getAccessibleUrl({ url: posterImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
              parts={playerParts}
              playbackRange={playbackRange}
              screenMode={showVideo ? MEDIA_SCREEN_MODE.video : MEDIA_SCREEN_MODE.none}
              sourceUrl={sourceUrl}
              onEnded={handleEnded}
              onPause={handlePause}
              onPlay={handlePlay}
              onPlayingPartIndexChange={handlePlayingPartIndexChange}
            />
            <CopyrightNotice value={copyrightNotice} />
          </Fragment>
        )}
        {!canRenderMediaPlayer && renderChapters()}
      </div>
    </div>
  );
}

MediaAnalysisDisplay.propTypes = {
  ...sectionDisplayProps
};

export default MediaAnalysisDisplay;
