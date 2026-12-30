import { firstBy } from 'thenby';
import { Radio } from '../../components/radio.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import cloneDeep from '../../utils/clone-deep.ts';
import { cssUrl } from '../../utils/css-utils.ts';
import Markdown from '../../components/markdown.tsx';
import UrlInput from '../../components/url-input.tsx';
import ItemPanel from '../../components/item-panel.tsx';
import { CHAPTER_TYPE, IMAGE_FIT } from './constants.ts';
import MediaSlideshowInfo from './media-slideshow-info.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import Timeline from '../../components/media-player/timeline.tsx';
import { formatMediaPosition } from '../../utils/media-utils.ts';
import { useService } from '../../components/container-context.ts';
import React, { Fragment, useEffect, useMemo, useState } from 'react';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import TrackEditor from '../../components/media-player/track-editor.tsx';
import { usePercentageFormat } from '../../components/locale-context.tsx';
import { ensureIsExcluded, removeItemAt } from '../../utils/array-utils.ts';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.tsx';
import { useMediaDurations } from '../../components/media-player/media-hooks.ts';
import EmptyState, { EMPTY_STATE_STATUS } from '../../components/empty-state.tsx';
import PlayerSettingsEditor from '../../components/media-player/player-settings-editor.tsx';
import { MEDIA_SCREEN_MODE, SOURCE_TYPE } from '../../domain/constants.ts';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MediaSlideshowContent } from './media-slideshow-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { ChangeEvent } from 'react';
import PlayerPreview from '../../components/media-player/player-preview.tsx';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

type Chapter = MediaSlideshowContent['chapters'][number];

const ensureChaptersOrder = (chapters: Chapter[]) =>
  chapters.sort(firstBy((chapter: Chapter) => chapter.startPosition));

function MediaSlideshowEditor({ content, onContentChanged }: SectionEditorProps<MediaSlideshowContent>) {
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const { t } = useTranslation('mediaSlideshow');
  const mediaSlideshowInfo = useService(MediaSlideshowInfo) as MediaSlideshowInfo;
  const formatPercentage: (value: number) => string = usePercentageFormat({ decimalPlaces: 2 });
  const [playingChapterIndex, setPlayingChapterIndex] = useState(0);
  const [selectedChapterIndex, setSelectedChapterIndex] = useState(0);
  const [selectedChapterFraction, setSelectedChapterFraction] = useState(0);

  const { sourceUrl, playbackRange, initialVolume, chapters } = content;

  const [mediaDuration] = useMediaDurations([
    getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
  ]);
  const sourceDuration = mediaDuration.duration;
  const canRenderMediaPlayer = !!sourceUrl;

  const playbackDuration = (playbackRange[1] - playbackRange[0]) * sourceDuration;
  const playerParts = useMemo(() => chapters.map(chapter => ({ startPosition: chapter.startPosition })), [chapters]);
  const timelineParts = useMemo(
    () =>
      chapters.map((chapter, index) => ({
        ...chapter,
        title: `${t('common:segment')} ${index + 1}`
      })),
    [chapters, t]
  );

  useEffect(() => {
    const nextChapterStartPosition = chapters[selectedChapterIndex + 1]?.startPosition || 1;
    setSelectedChapterFraction(nextChapterStartPosition - chapters[selectedChapterIndex].startPosition);
  }, [chapters, selectedChapterIndex, playbackDuration]);

  const changeContent = (newContentValues: Partial<MediaSlideshowContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleTrackContentChange = (changedContent: Partial<MediaSlideshowContent>) => {
    changeContent(changedContent);
  };

  const handlePlayerSettingsContentChange = (changedContent: Partial<MediaSlideshowContent>) => {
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
    const chapter = { ...mediaSlideshowInfo.getDefaultChapter(), startPosition };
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

  const handleChapterTypeChange = (event: RadioChangeEvent<Chapter['type']>) => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].type = value;
    newChapters[selectedChapterIndex].text = '';
    newChapters[selectedChapterIndex].image = mediaSlideshowInfo.getDefaultChapterImage();
    changeContent({ chapters: newChapters });
  };

  const handleChapterImageSourceUrlChange = (value: string) => {
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].image.sourceUrl = value;
    changeContent({ chapters: newChapters });
  };

  const handleChapterImageFitChange = (event: RadioChangeEvent<Chapter['image']['fit']>) => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].image.fit = value;
    changeContent({ chapters: newChapters });
  };

  const handleChapterImageCopyrightNoticeChanged = (value: string) => {
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].image.copyrightNotice = value;
    changeContent({ chapters: newChapters });
  };

  const handleChapterTextChanged = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].text = value;
    changeContent({ chapters: newChapters });
  };

  const handlePlayingPartIndexChange = (partIndex: number) => {
    setPlayingChapterIndex(Math.max(partIndex, 0));
  };

  const renderPlayingChapterImage = () => {
    if (playingChapterIndex === -1) {
      return null;
    }

    const { sourceUrl: imageSourceUrl, fit: imageFit } = chapters[playingChapterIndex].image;

    const imageUrl = getAccessibleUrl({ url: imageSourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

    if (!imageUrl) {
      return null;
    }

    return (
      <div className="size-full">
        <div
          className="flex size-full items-center justify-center bg-center bg-no-repeat"
          style={{ backgroundImage: cssUrl(imageUrl), backgroundSize: imageFit }}
        />
      </div>
    );
  };

  const allowedImageSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);

  return (
    <div className="relative">
      <Form layout="horizontal" labelAlign="left">
        <ItemPanel header={t('common:track')}>
          <TrackEditor content={content} useName={false} onContentChange={handleTrackContentChange} />
        </ItemPanel>

        <ItemPanel header={t('common:player')}>
          <PlayerSettingsEditor useWidth content={content} onContentChange={handlePlayerSettingsContentChange} />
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
                allowPlaybackRate
                volume={initialVolume}
                parts={playerParts}
                screenWidth={50}
                playbackRange={playbackRange}
                screenMode={MEDIA_SCREEN_MODE.audio}
                customScreenOverlay={renderPlayingChapterImage()}
                onPlayingPartIndexChange={handlePlayingPartIndexChange}
                sourceUrl={getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
              />
            )}
          </PlayerPreview>

          <Timeline
            parts={timelineParts}
            durationInMilliseconds={playbackDuration}
            selectedPartIndex={selectedChapterIndex}
            onPartAdd={handleChapterAdd}
            onPartClick={handleChapterClick}
            onPartDelete={handleChapterDelete}
            onStartPositionChange={handleChapterStartPositionChange}
          />

          {!!chapters.length && (
            <Fragment key={selectedChapterIndex}>
              <FormItem label={t('common:startTimecode')} columns="editor">
                <span className="pl-2.5">
                  {formatMediaPosition({
                    formatPercentage,
                    position: chapters[selectedChapterIndex].startPosition,
                    duration: playbackDuration
                  })}
                </span>
              </FormItem>
              <FormItem label={t('common:duration')} columns="editor">
                <span className="pl-2.5">
                  {formatMediaPosition({
                    formatPercentage,
                    position: selectedChapterFraction,
                    duration: playbackDuration
                  })}
                </span>
              </FormItem>
              <FormItem label={t('common:type')} columns="editor">
                <RadioGroup value={chapters[selectedChapterIndex].type} onChange={handleChapterTypeChange}>
                  <RadioButton value={CHAPTER_TYPE.image}>{t('chapterType_image')}</RadioButton>
                  <RadioButton value={CHAPTER_TYPE.text}>{t('chapterType_text')}</RadioButton>
                </RadioGroup>
              </FormItem>
              {chapters[selectedChapterIndex].type === CHAPTER_TYPE.image && (
                <Fragment>
                  <FormItem label={t('common:url')} columns="editor">
                    <UrlInput
                      value={chapters[selectedChapterIndex].image.sourceUrl}
                      onChange={handleChapterImageSourceUrlChange}
                      allowedSourceTypes={allowedImageSourceTypes}
                    />
                  </FormItem>
                  <FormItem
                    label={<Info tooltip={<Markdown>{t('imageFitInfoMarkdown')}</Markdown>}>{t('imageFit')}</Info>}
                    columns="editor"
                  >
                    <RadioGroup value={chapters[selectedChapterIndex].image.fit} onChange={handleChapterImageFitChange}>
                      <RadioButton value={IMAGE_FIT.cover}>{t('imageFit_cover')}</RadioButton>
                      <RadioButton value={IMAGE_FIT.contain}>{t('imageFit_contain')}</RadioButton>
                    </RadioGroup>
                  </FormItem>
                  <FormItem label={t('common:copyrightNotice')} columns="editor">
                    <CopyrightNoticeEditor
                      value={chapters[selectedChapterIndex].image.copyrightNotice}
                      sourceUrl={chapters[selectedChapterIndex].image.sourceUrl}
                      onChange={handleChapterImageCopyrightNoticeChanged}
                    />
                  </FormItem>
                </Fragment>
              )}
              {chapters[selectedChapterIndex].type === CHAPTER_TYPE.text && (
                <FormItem label={t('common:text')} columns="editor">
                  <MarkdownInput value={chapters[selectedChapterIndex].text} onChange={handleChapterTextChanged} />
                </FormItem>
              )}
            </Fragment>
          )}
        </ItemPanel>
      </Form>
    </div>
  );
}

export default MediaSlideshowEditor;
