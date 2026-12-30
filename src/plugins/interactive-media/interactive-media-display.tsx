import { cn } from 'cn';
import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import Markdown from '../../components/markdown.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import CardSelector from '../../components/card-selector.tsx';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import IterationPanel from '../../components/iteration-panel.tsx';
import React, { Fragment, useMemo, useRef, useState } from 'react';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import { ensureIsIncluded, replaceItemAt } from '../../utils/array-utils.ts';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import {
  IconChevronLeft,
  IconChevronLeftPipe,
  IconChevronRight,
  IconCheck,
  IconX
} from '../../components/icons/icons.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { InteractiveMediaContent } from './interactive-media-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { MediaPlayerApi } from '../../components/media-player/media-player-types.ts';

const RadioGroup = Radio.Group;

function InteractiveMediaDisplay({ content }: SectionDisplayProps<InteractiveMediaContent>) {
  const { playbackRange, aspectRatio, showVideo, posterImage, copyrightNotice, width, initialVolume, chapters } =
    content;

  const mediaPlayerRef = useRef<MediaPlayerApi | null>(null);
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const { t } = useTranslation('interactiveMedia');

  const [isMediaReady, setIsMediaReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [visitedChapters, setVisitedChapters] = useState<number[]>([]);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [interactingChapterIndex, setInteractingChapterIndex] = useState(-1);
  const [selectedAnswerPerChapter, setSelectedAnswerPerChapter] = useState(chapters.map(() => -1));

  const playerParts = useMemo(() => chapters.map(chapter => ({ startPosition: chapter.startPosition })), [chapters]);

  const chapterCards = useMemo(
    () =>
      chapters.map((chapter, index) => ({
        label: (index + 1).toString(),
        tooltip: chapter.title
      })),
    [chapters]
  );

  const sourceUrl = getAccessibleUrl({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const canRenderMediaPlayer = !!sourceUrl;

  const handleMediaReady = () => {
    setIsMediaReady(true);
  };

  const handlePartEndReached = (partIndex: number) => {
    setInteractingChapterIndex(partIndex);
    mediaPlayerRef.current?.pause();
    setVisitedChapters(ensureIsIncluded(visitedChapters, partIndex));
  };

  const handleSeek = () => {
    setInteractingChapterIndex(-1);
  };

  const handleResetChaptersClick = () => {
    mediaPlayerRef.current?.reset();
    setSelectedAnswerPerChapter(chapters.map(() => -1));
    setInteractingChapterIndex(-1);
    setVisitedChapters([]);
  };

  const handleGotoChapterClick = (chapterIndex: number) => {
    setInteractingChapterIndex(-1);
    mediaPlayerRef.current?.play();
    mediaPlayerRef.current?.seekToPart(chapterIndex);
  };

  const handleNextChapterClick = () => {
    handleGotoChapterClick(currentChapterIndex + 1);
  };

  const handleReplayChapterClick = () => {
    handleGotoChapterClick(currentChapterIndex);
  };

  const handleAnswerIndexChange = (event: RadioChangeEvent<number>) => {
    const { value } = event.target;
    setSelectedAnswerPerChapter(replaceItemAt(selectedAnswerPerChapter, value, interactingChapterIndex));
  };

  const handleEnterFullscreen = () => {
    setIsFullscreen(true);
  };

  const handleExitFullscreen = () => {
    setIsFullscreen(false);
  };

  const renderAnswerRadio = (answer: string, index: number) => {
    const correctAnswerIndex = chapters[interactingChapterIndex].correctAnswerIndex;
    const userSelectedAnswerIndex = selectedAnswerPerChapter[interactingChapterIndex];
    const isCurrentAnswerSelected = userSelectedAnswerIndex === index;
    const isCorrectAnswerSelected = isCurrentAnswerSelected && userSelectedAnswerIndex === correctAnswerIndex;
    const isIncorrectAnswerSelected = isCurrentAnswerSelected && userSelectedAnswerIndex !== correctAnswerIndex;

    return (
      <Radio value={index} key={index}>
        <div className="grid auto-cols-max grid-flow-col items-center gap-control-wide">
          <Markdown tag="div" inline>
            {answer}
          </Markdown>
          <div className="w-5">
            {!!isCorrectAnswerSelected && (
              <div className="text-success">
                <IconCheck aria-label="Correct" />
              </div>
            )}
            {!!isIncorrectAnswerSelected && (
              <div className="text-destructive">
                <IconX aria-label="Incorrect" />
              </div>
            )}
          </div>
        </div>
      </Radio>
    );
  };

  const renderInteractionOverlay = () => {
    if (interactingChapterIndex === -1) {
      return null;
    }

    const controlsClasses = cn(
      'grid flex-none auto-cols-max grid-flow-col items-center gap-control-wide [justify-content:end]',
      isFullscreen && 'm-[0_40px_40px_0]'
    );

    return (
      <div className="flex size-full flex-col items-stretch overflow-auto bg-background-light p-content">
        <div className="flex-none text-(length:--oma-font-size-sm)">{chapters[interactingChapterIndex].title}</div>
        <div className="mx-auto my-0 flex w-[70%] flex-auto flex-col items-center justify-center p-[15px] phone:w-full">
          <Markdown>{chapters[interactingChapterIndex].text}</Markdown>
          <RadioGroup onChange={handleAnswerIndexChange} value={selectedAnswerPerChapter[interactingChapterIndex]}>
            <div className="inline-flex flex-col gap-2">
              {chapters[interactingChapterIndex].answers.map(renderAnswerRadio)}
            </div>
          </RadioGroup>
        </div>
        <div className={controlsClasses}>
          {interactingChapterIndex === chapters.length - 1 && (
            <Button aria-label={t('common:reset')} onClick={handleResetChaptersClick}>
              <IconChevronLeftPipe />
              <span className="phone:hidden">{t('common:reset')}</span>
            </Button>
          )}

          <Button variant="outline" aria-label={t('replay')} onClick={handleReplayChapterClick}>
            <IconChevronLeft />
            <span className="phone:hidden">{t('replay')}</span>
          </Button>

          {interactingChapterIndex < chapters.length - 1 && (
            <Button aria-label={t('continue')} onClick={handleNextChapterClick}>
              <IconChevronRight />
              <span className="phone:hidden">{t('continue')}</span>
            </Button>
          )}
        </div>
      </div>
    );
  };

  const renderChaptersProgressBar = () => {
    return (
      <div className="-mt-control -ml-control flex items-center justify-between pt-5 pb-2.5 *:last:mt-control *:last:ml-control">
        <div className="-mt-control-wide -ml-control-wide flex flex-wrap items-center *:mt-control-wide *:ml-control-wide">
          <div>{t('currentProgress')}:</div>
          <CardSelector
            cards={chapterCards}
            selectedCardIndex={currentChapterIndex}
            visitedCardIndices={visitedChapters}
            onCardSelected={handleGotoChapterClick}
            disabled={!isMediaReady}
          />
        </div>
        <IterationPanel
          itemCount={chapters.length}
          selectedItemIndex={currentChapterIndex}
          onPreviousClick={handleReplayChapterClick}
          onResetClick={handleResetChaptersClick}
          onNextClick={handleNextChapterClick}
          disabled={!isMediaReady}
          alwaysAllowPreviousClick
        />
      </div>
    );
  };

  const allowDownload = isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  return (
    <div>
      <div className={`${contentWidthClassName(width || 100)} relative mx-auto my-0`}>
        {!!canRenderMediaPlayer && (
          <Fragment>
            <MediaPlayer
              allowDownload={allowDownload}
              allowMediaInfo
              allowFullscreen
              allowPlaybackRate
              aspectRatio={aspectRatio}
              customScreenOverlay={renderInteractionOverlay()}
              customUnderControlsContent={renderChaptersProgressBar()}
              initialVolume={initialVolume}
              mediaPlayerRef={mediaPlayerRef}
              parts={playerParts}
              playbackRange={playbackRange}
              posterImageUrl={getAccessibleUrl({ url: posterImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
              screenMode={showVideo ? MEDIA_SCREEN_MODE.video : MEDIA_SCREEN_MODE.audio}
              sourceUrl={sourceUrl}
              onEnterFullscreen={handleEnterFullscreen}
              onExitFullscreen={handleExitFullscreen}
              onPartEndReached={handlePartEndReached}
              onPlayingPartIndexChange={setCurrentChapterIndex}
              onReady={handleMediaReady}
              onSeek={handleSeek}
            />
            <CopyrightNotice value={copyrightNotice} />
          </Fragment>
        )}
      </div>
    </div>
  );
}

export default InteractiveMediaDisplay;
