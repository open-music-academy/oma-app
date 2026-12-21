import classNames from 'classnames';
import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import Markdown from '../../components/markdown.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import CardSelector from '../../components/card-selector.jsx';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.js';
import IterationPanel from '../../components/iteration-panel.jsx';
import React, { Fragment, useMemo, useRef, useState } from 'react';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import { ensureIsIncluded, replaceItemAt } from '../../utils/array-utils.js';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.js';
import {
  ChevronLeftIcon,
  ChevronLeftPipeIcon,
  ChevronRightIcon,
  CheckMarkIcon,
  XIcon
} from '../../components/icons/icons.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';

const RadioGroup = Radio.Group;

function InteractiveMediaDisplay({ content }) {
  const { playbackRange, aspectRatio, showVideo, posterImage, copyrightNotice, width, initialVolume, chapters } =
    content;

  const mediaPlayerRef = useRef();
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('interactiveMedia');

  const [isMediaReady, setIsMediaReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [visitedChapters, setVisitedChapters] = useState([]);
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

  const handlePartEndReached = partIndex => {
    setInteractingChapterIndex(partIndex);
    mediaPlayerRef.current.pause();
    setVisitedChapters(ensureIsIncluded(visitedChapters, partIndex));
  };

  const handleSeek = () => {
    setInteractingChapterIndex(-1);
  };

  const handleResetChaptersClick = () => {
    mediaPlayerRef.current.reset();
    setSelectedAnswerPerChapter(chapters.map(() => -1));
    setInteractingChapterIndex(-1);
    setVisitedChapters([]);
  };

  const handleGotoChapterClick = chapterIndex => {
    setInteractingChapterIndex(-1);
    mediaPlayerRef.current.play();
    mediaPlayerRef.current.seekToPart(chapterIndex);
  };

  const handleNextChapterClick = () => {
    handleGotoChapterClick(currentChapterIndex + 1);
  };

  const handleReplayChapterClick = () => {
    handleGotoChapterClick(currentChapterIndex);
  };

  const handleAnswerIndexChange = event => {
    const { value } = event.target;
    setSelectedAnswerPerChapter(replaceItemAt(selectedAnswerPerChapter, value, interactingChapterIndex));
  };

  const handleEnterFullscreen = () => {
    setIsFullscreen(true);
  };

  const handleExitFullscreen = () => {
    setIsFullscreen(false);
  };

  const renderAnswerRadio = (answer, index) => {
    const correctAnswerIndex = chapters[interactingChapterIndex].correctAnswerIndex;
    const userSelectedAnswerIndex = selectedAnswerPerChapter[interactingChapterIndex];
    const isCurrentAnswerSelected = userSelectedAnswerIndex === index;
    const isCorrectAnswerSelected = isCurrentAnswerSelected && userSelectedAnswerIndex === correctAnswerIndex;
    const isIncorrectAnswerSelected = isCurrentAnswerSelected && userSelectedAnswerIndex !== correctAnswerIndex;

    return (
      <Radio value={index} key={index}>
        <div className="InteractiveMediaDisplay-overlayChapterAnswer grid auto-cols-max grid-flow-col items-center gap-control-wide">
          <Markdown tag="div" inline>
            {answer}
          </Markdown>
          <div className="InteractiveMediaDisplay-answerMark w-5">
            {!!isCorrectAnswerSelected && (
              <div className="InteractiveMediaDisplay-correctAnswerMark text-success">
                <CheckMarkIcon aria-label="check" />
              </div>
            )}
            {!!isIncorrectAnswerSelected && (
              <div className="InteractiveMediaDisplay-incorrectAnswerMark text-destructive">
                <XIcon aria-label="close" />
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

    const controlsClasses = classNames(
      'InteractiveMediaDisplay-overlayChapterControls',
      'grid flex-none auto-cols-max grid-flow-col items-center gap-control-wide [justify-content:end]',
      { 'is-fullscreen m-[0_40px_40px_0]': isFullscreen }
    );

    return (
      <div className="InteractiveMediaDisplay-overlay flex size-full flex-col items-stretch overflow-auto bg-background-light p-content">
        <div className="InteractiveMediaDisplay-overlayChapterTitle flex-none text-(length:--oma-font-size-sm)">
          {chapters[interactingChapterIndex].title}
        </div>
        <div className="InteractiveMediaDisplay-overlayChapterContent mx-auto my-0 flex w-[70%] flex-auto flex-col items-center justify-center p-[15px] phone:w-full">
          <Markdown>{chapters[interactingChapterIndex].text}</Markdown>
          <RadioGroup
            onChange={handleAnswerIndexChange}
            className="InteractiveMediaDisplay-overlayChapterAnswers"
            value={selectedAnswerPerChapter[interactingChapterIndex]}
          >
            <div className="inline-flex flex-col gap-2">
              {chapters[interactingChapterIndex].answers.map(renderAnswerRadio)}
            </div>
          </RadioGroup>
        </div>
        <div className={controlsClasses}>
          {interactingChapterIndex === chapters.length - 1 && (
            <Button onClick={handleResetChaptersClick} className="InteractiveMediaDisplay-overlayChapterControlsButton">
              <ChevronLeftPipeIcon />
              <span>{t('common:reset')}</span>
            </Button>
          )}

          <Button
            variant="outline"
            onClick={handleReplayChapterClick}
            className="InteractiveMediaDisplay-overlayChapterControlsButton"
          >
            <ChevronLeftIcon />
            <span>{t('replay')}</span>
          </Button>

          {interactingChapterIndex < chapters.length - 1 && (
            <Button onClick={handleNextChapterClick} className="InteractiveMediaDisplay-overlayChapterControlsButton">
              <ChevronRightIcon />
              <span>{t('continue')}</span>
            </Button>
          )}
        </div>
      </div>
    );
  };

  const renderChaptersProgressBar = () => {
    return (
      <div className="InteractiveMediaDisplay-chaptersProgressBar">
        <div className="InteractiveMediaDisplay-chaptersProgressBarCards">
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
    <div className="InteractiveMediaDisplay">
      <div className={`InteractiveMediaDisplay-content ${contentWidthClassName(width || 100)} relative mx-auto my-0`}>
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

InteractiveMediaDisplay.propTypes = {
  ...sectionDisplayProps
};

export default InteractiveMediaDisplay;
