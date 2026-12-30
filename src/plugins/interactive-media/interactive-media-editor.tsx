import { firstBy } from 'thenby';
import { useTranslation } from 'react-i18next';
import cloneDeep from '../../utils/clone-deep.ts';
import { Input } from '../../components/input.tsx';
import { Tooltip } from '../../components/tooltip.tsx';
import { Button } from '../../components/ui/button.tsx';
import ItemPanel from '../../components/item-panel.tsx';
import { removeItemAt } from '../../utils/array-utils.ts';
import ClientConfig from '../../bootstrap/client-config.ts';
import DeleteButton from '../../components/delete-button.tsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import InteractiveMediaInfo from './interactive-media-info.tsx';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { IconCheck, IconPlus } from '../../components/icons/icons.tsx';
import Timeline from '../../components/media-player/timeline.tsx';
import { useService } from '../../components/container-context.js';
import React, { Fragment, useEffect, useMemo, useState } from 'react';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import TrackEditor from '../../components/media-player/track-editor.tsx';
import { usePercentageFormat } from '../../components/locale-context.jsx';
import { useMediaDurations } from '../../components/media-player/media-hooks.js';
import EmptyState, { EMPTY_STATE_STATUS } from '../../components/empty-state.tsx';
import { formatMediaPosition, shouldDisableVideo } from '../../utils/media-utils.ts';
import PlayerSettingsEditor from '../../components/media-player/player-settings-editor.tsx';
import TimecodeFineTunningInput from '../../components/media-player/timecode-fine-tunning-input.tsx';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { InteractiveMediaContent } from './interactive-media-info.tsx';
import type { ChangeEvent } from 'react';
import PlayerPreview from '../../components/media-player/player-preview.tsx';

type Chapter = InteractiveMediaContent['chapters'][number];

const ensureChaptersOrder = (chapters: Chapter[]) =>
  chapters.sort(firstBy((chapter: Chapter) => chapter.startPosition));

function InteractiveMediaEditor({ content, onContentChanged }: SectionEditorProps<InteractiveMediaContent>) {
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const { t } = useTranslation('interactiveMedia');
  const interactiveMediaInfo = useService(InteractiveMediaInfo) as InteractiveMediaInfo;
  const formatPercentage: (value: number) => string = usePercentageFormat({ decimalPlaces: 2 });

  const [selectedChapterIndex, setSelectedChapterIndex] = useState(0);
  const [selectedChapterFraction, setSelectedChapterFraction] = useState(0);
  const [disableVideo, setDisableVideo] = useState(shouldDisableVideo(content.sourceUrl));

  const { sourceUrl, playbackRange, aspectRatio, showVideo, posterImage, initialVolume, chapters } = content;

  const [mediaDuration] = useMediaDurations([
    getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
  ]);
  const sourceDuration = mediaDuration.duration;
  const canRenderMediaPlayer = !!sourceUrl;

  const playbackDuration = (playbackRange[1] - playbackRange[0]) * sourceDuration;
  const playerParts = useMemo(() => chapters.map(chapter => ({ startPosition: chapter.startPosition })), [chapters]);

  const selectedChapterStartTimecode = useMemo(
    () => chapters[selectedChapterIndex].startPosition * playbackDuration,
    [chapters, selectedChapterIndex, playbackDuration]
  );

  const selectedChapterLowerTimecodeLimit = useMemo(() => {
    const previousChapter = chapters[selectedChapterIndex - 1];
    return previousChapter ? previousChapter.startPosition * playbackDuration : 0;
  }, [chapters, selectedChapterIndex, playbackDuration]);

  const selectedChapterUpperTimecodeLimit = useMemo(() => {
    const nextChapter = chapters[selectedChapterIndex + 1];
    return nextChapter ? nextChapter.startPosition * playbackDuration : playbackDuration;
  }, [chapters, selectedChapterIndex, playbackDuration]);

  useEffect(() => {
    const nextChapterStartPosition = chapters[selectedChapterIndex + 1]?.startPosition || 1;
    setSelectedChapterFraction(nextChapterStartPosition - chapters[selectedChapterIndex].startPosition);
  }, [chapters, selectedChapterIndex, playbackDuration]);

  const changeContent = (newContentValues: Partial<InteractiveMediaContent>) => {
    const newContent = { ...content, ...newContentValues };
    const shouldDisableVideoOnNewUrl = shouldDisableVideo(newContent.sourceUrl);
    const shouldDisableVideoOnOldUrl = shouldDisableVideo(content.sourceUrl);

    const autoEnableVideo = !!shouldDisableVideoOnOldUrl && !shouldDisableVideoOnNewUrl;
    const autoDisableVideo = !!shouldDisableVideoOnNewUrl;
    newContent.showVideo = autoDisableVideo ? false : autoEnableVideo || newContent.showVideo;
    newContent.posterImage = autoDisableVideo ? { sourceUrl: '' } : newContent.posterImage;

    setDisableVideo(autoDisableVideo);
    onContentChanged(newContent);
  };

  const handleTrackContentChange = (changedContent: Partial<InteractiveMediaContent>) => {
    changeContent(changedContent);
  };

  const handlePlayerSettingsContentChange = (changedContent: Partial<InteractiveMediaContent>) => {
    changeContent(changedContent);
  };

  const handleChapterStartPositionChange = (key: string, newStartPosition: number) => {
    const chapter = chapters.find(p => p.key === key);
    if (chapter) {
      chapter.startPosition = newStartPosition;
    }
    const newChapters = [...chapters];
    changeContent({ chapters: newChapters });
  };

  const handleChapterAdd = (startPosition: number) => {
    const chapter = { ...interactiveMediaInfo.getDefaultChapter(), startPosition };
    const newChapters = ensureChaptersOrder([...chapters, chapter]);
    changeContent({ chapters: newChapters });
  };

  const handleChapterDelete = (key: string) => {
    const chapterIndex = chapters.findIndex(p => p.key === key);
    const deletedChapterStartPosition = chapters[chapterIndex].startPosition;
    const newChapters = removeItemAt(chapters, chapterIndex);
    const followingChapter = newChapters[chapterIndex];
    if (followingChapter) {
      followingChapter.startPosition = deletedChapterStartPosition;
    }
    if (selectedChapterIndex > newChapters.length - 1) {
      setSelectedChapterIndex(newChapters.length - 1);
    }
    changeContent({ chapters: newChapters });
  };

  const handleChapterClick = (key: string) => {
    const chapterIndex = chapters.findIndex(p => p.key === key);
    setSelectedChapterIndex(chapterIndex);
  };

  const handleChapterStartTimecodeChange = (newStartTime: number) => {
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex] = {
      ...newChapters[selectedChapterIndex],
      startPosition: newStartTime / playbackDuration
    };
    changeContent({ chapters: newChapters });
  };

  const handleChapterTitleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex] = { ...newChapters[selectedChapterIndex], title: value };
    changeContent({ chapters: newChapters });
  };

  const handleChapterTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex] = { ...newChapters[selectedChapterIndex], text: value };
    changeContent({ chapters: newChapters });
  };

  const handleChapterAnswerChanged = (index: number, event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].answers[index] = value;
    changeContent({ chapters: newChapters });
  };

  const handleChapterAnswerMarkClick = (index: number) => {
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].correctAnswerIndex = index;
    changeContent({ chapters: newChapters });
  };

  const handleChapterAnswerDeleteClick = (index: number) => {
    const newChapters = cloneDeep(chapters);
    const currentChapter = newChapters[selectedChapterIndex];

    currentChapter.answers = removeItemAt(currentChapter.answers, index);

    let newCorrectAnswerIndex;
    if (index > currentChapter.correctAnswerIndex) {
      newCorrectAnswerIndex = currentChapter.correctAnswerIndex;
    } else if (index < currentChapter.correctAnswerIndex) {
      newCorrectAnswerIndex = currentChapter.correctAnswerIndex - 1;
    } else {
      newCorrectAnswerIndex = currentChapter.answers.length ? 0 : -1;
    }

    currentChapter.correctAnswerIndex = newCorrectAnswerIndex;

    changeContent({ chapters: newChapters });
  };

  const handleNewChapterAnswerClick = () => {
    const newChapters = cloneDeep(chapters);
    const currentChapter = newChapters[selectedChapterIndex];

    currentChapter.answers.push('');
    if (currentChapter.correctAnswerIndex === -1) {
      currentChapter.correctAnswerIndex = 0;
    }

    changeContent({ chapters: newChapters });
  };

  const renderAnswer = (answer: string, index: number) => (
    <div className="mb-content grid grid-cols-[1fr_auto_auto] items-center" key={index}>
      <MarkdownInput
        inline
        value={answer}
        disabled={!selectedChapterFraction}
        onChange={event => handleChapterAnswerChanged(index, event)}
      />
      <Tooltip title={t('markCorrectAnswer')}>
        <Button
          aria-label="Correct answer"
          variant="link"
          aria-pressed={chapters[selectedChapterIndex].correctAnswerIndex === index}
          className={
            chapters[selectedChapterIndex].correctAnswerIndex === index
              ? 'text-success disabled:text-success'
              : 'text-disabled hovered:text-success active:text-success'
          }
          disabled={!selectedChapterFraction}
          onClick={() => handleChapterAnswerMarkClick(index)}
          size="icon"
        >
          <IconCheck />
        </Button>
      </Tooltip>
      <DeleteButton onClick={() => handleChapterAnswerDeleteClick(index)} />
    </div>
  );

  return (
    <div className="relative">
      <Form layout="horizontal" labelAlign="left">
        <ItemPanel header={t('common:track')}>
          <TrackEditor content={content} useName={false} onContentChange={handleTrackContentChange} />
        </ItemPanel>

        <ItemPanel header={t('common:player')}>
          <PlayerSettingsEditor
            useShowVideo
            useAspectRatio
            usePosterImage
            useWidth
            content={content}
            disableVideo={disableVideo}
            onContentChange={handlePlayerSettingsContentChange}
          />
        </ItemPanel>

        <ItemPanel header={t('common:segments')}>
          <PlayerPreview>
            {!canRenderMediaPlayer && (
              <EmptyState
                title={t('common:cannotPlayMediaEmptyStateTitle')}
                subtitle={t('common:cannotPlayMediaEmptyStateSubtitle')}
                status={EMPTY_STATE_STATUS.error}
              />
            )}
            {!!canRenderMediaPlayer && (
              <MediaPlayer
                allowLoop
                allowMediaInfo
                allowPartClick
                allowPlaybackRate
                aspectRatio={aspectRatio}
                parts={playerParts}
                playbackRange={playbackRange}
                posterImageUrl={getAccessibleUrl({ url: posterImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
                screenWidth={50}
                screenMode={!disableVideo && showVideo ? MEDIA_SCREEN_MODE.video : MEDIA_SCREEN_MODE.audio}
                sourceUrl={getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
                volume={initialVolume}
              />
            )}
          </PlayerPreview>

          <Timeline
            durationInMilliseconds={playbackDuration}
            parts={chapters}
            selectedPartIndex={selectedChapterIndex}
            onPartAdd={handleChapterAdd}
            onPartClick={handleChapterClick}
            onPartDelete={handleChapterDelete}
            onStartPositionChange={handleChapterStartPositionChange}
          />

          {!!chapters.length && (
            <Fragment>
              <FormItem label={t('common:startTimecode')} columns="editor">
                {!playbackDuration && formatPercentage(chapters[selectedChapterIndex].startPosition)}
                {!!playbackDuration && (
                  <TimecodeFineTunningInput
                    key={selectedChapterIndex}
                    disabled={selectedChapterIndex === 0}
                    lowerLimit={selectedChapterLowerTimecodeLimit}
                    upperLimit={selectedChapterUpperTimecodeLimit}
                    value={selectedChapterStartTimecode}
                    onValueChange={handleChapterStartTimecodeChange}
                  />
                )}
              </FormItem>
              <FormItem label={t('common:duration')} columns="editor">
                {formatMediaPosition({
                  formatPercentage,
                  position: selectedChapterFraction,
                  duration: playbackDuration,
                  millisecondsLength: 3
                })}
              </FormItem>
              <FormItem label={t('common:title')} columns="editor">
                <Input
                  disabled={!selectedChapterFraction}
                  onChange={handleChapterTitleChange}
                  value={chapters[selectedChapterIndex].title}
                />
              </FormItem>
              <FormItem label={t('common:text')} columns="editor">
                <MarkdownInput
                  preview
                  disabled={!selectedChapterFraction}
                  onChange={handleChapterTextChange}
                  value={chapters?.[selectedChapterIndex].text || ''}
                />
              </FormItem>
              <FormItem columns="editor-without-label">
                <div>{t('addAnswerInfo')}</div>
              </FormItem>
              <FormItem label={t('answers')} columns="editor">
                {(chapters?.[selectedChapterIndex].answers || []).map(renderAnswer)}
                <Tooltip title={t('addAnswer')}>
                  <Button
                    aria-label="Add answer"
                    size="icon-sm"
                    disabled={!selectedChapterFraction}
                    onClick={handleNewChapterAnswerClick}
                    className="rounded-full"
                  >
                    <IconPlus />
                  </Button>
                </Tooltip>
              </FormItem>
            </Fragment>
          )}
        </ItemPanel>
      </Form>
    </div>
  );
}

export default InteractiveMediaEditor;
