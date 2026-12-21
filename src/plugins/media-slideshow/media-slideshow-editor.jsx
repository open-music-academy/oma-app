import by from 'thenby';
import { Radio } from '../../components/radio.tsx';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import cloneDeep from '../../utils/clone-deep.js';
import { cssUrl } from '../../utils/css-utils.js';
import Markdown from '../../components/markdown.jsx';
import UrlInput from '../../components/url-input.jsx';
import ItemPanel from '../../components/item-panel.jsx';
import { CHAPTER_TYPE, IMAGE_FIT } from './constants.js';
import MediaSlideshowInfo from './media-slideshow-info.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import MarkdownInput from '../../components/markdown-input.jsx';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import Timeline from '../../components/media-player/timeline.jsx';
import { formatMediaPosition } from '../../utils/media-utils.js';
import { useService } from '../../components/container-context.js';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import React, { Fragment, useEffect, useMemo, useState } from 'react';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import TrackEditor from '../../components/media-player/track-editor.jsx';
import { usePercentageFormat } from '../../components/locale-context.jsx';
import { ensureIsExcluded, removeItemAt } from '../../utils/array-utils.js';
import CopyrightNoticeEditor from '../../components/copyright-notice-editor.jsx';
import { useMediaDurations } from '../../components/media-player/media-hooks.js';
import EmptyState, { EMPTY_STATE_STATUS } from '../../components/empty-state.jsx';
import PlayerSettingsEditor from '../../components/media-player/player-settings-editor.jsx';
import { MEDIA_SCREEN_MODE, SOURCE_TYPE } from '../../domain/constants.js';
import { Form, FormItem } from '../../components/form.tsx';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

const ensureChaptersOrder = chapters => chapters.sort(by(chapter => chapter.startPosition));

function MediaSlideshowEditor({ content, onContentChanged }) {
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('mediaSlideshow');
  const mediaSlideshowInfo = useService(MediaSlideshowInfo);
  const formatPercentage = usePercentageFormat({ decimalPlaces: 2 });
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

  const changeContent = newContentValues => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleTrackContentChange = changedContent => {
    changeContent(changedContent);
  };

  const handlePlayerSettingsContentChange = changedContent => {
    changeContent(changedContent);
  };

  const handleChapterStartPositionChange = (key, newStartPosition) => {
    const chapter = chapters.find(p => p.key === key);
    chapter.startPosition = newStartPosition;
    const newChapters = [...chapters];
    changeContent({ chapters: newChapters });
  };

  const handleChapterAdd = startPosition => {
    const chapter = { ...mediaSlideshowInfo.getDefaultChapter(t), startPosition };
    const newChapters = ensureChaptersOrder([...chapters, chapter]);
    changeContent({ chapters: newChapters });
  };

  const handleChapterDelete = key => {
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

  const handleChapterClick = key => {
    const chapterIndex = chapters.findIndex(p => p.key === key);
    setSelectedChapterIndex(chapterIndex);
  };

  const handleChapterTypeChange = event => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].type = value;
    newChapters[selectedChapterIndex].text = '';
    newChapters[selectedChapterIndex].image = mediaSlideshowInfo.getDefaultChapterImage();
    changeContent({ chapters: newChapters });
  };

  const handleChapterImageSourceUrlChange = value => {
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].image.sourceUrl = value;
    changeContent({ chapters: newChapters });
  };

  const handleChapterImageFitChange = event => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].image.fit = value;
    changeContent({ chapters: newChapters });
  };

  const handleChapterImageCopyrightNoticeChanged = value => {
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].image.copyrightNotice = value;
    changeContent({ chapters: newChapters });
  };

  const handleChapterTextChanged = event => {
    const { value } = event.target;
    const newChapters = cloneDeep(chapters);
    newChapters[selectedChapterIndex].text = value;
    changeContent({ chapters: newChapters });
  };

  const handlePlayingPartIndexChange = partIndex => {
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
      <div className="MediaSlideshow-chapterImageOverlayWrapper size-full">
        <div
          className="MediaSlideshow-chapterImageOverlay flex size-full items-center justify-center bg-center bg-no-repeat"
          style={{ backgroundImage: cssUrl(imageUrl), backgroundSize: imageFit }}
        />
      </div>
    );
  };

  const allowedImageSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);

  return (
    <div className="MediaSlideshowEditor relative">
      <Form layout="horizontal" labelAlign="left">
        <ItemPanel header={t('common:track')}>
          <TrackEditor content={content} useName={false} onContentChange={handleTrackContentChange} />
        </ItemPanel>

        <ItemPanel header={t('common:player')}>
          <PlayerSettingsEditor useWidth content={content} onContentChange={handlePlayerSettingsContentChange} />
        </ItemPanel>

        <ItemPanel header={t('common:segments')}>
          <div className="MediaSlideshowEditor-playerPreview -mx-content! -mt-content! mb-[40px]! bg-background-light! p-content! [border-bottom:1px_solid_var(--oma-border)]! [border-top:none]!">
            <div className="MediaSlideshowEditor-playerPreviewLabel flex justify-end pb-[5px] text-(length:--oma-font-size-sm) italic">
              {t('common:preview')}
            </div>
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
          </div>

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
                <span className="MediaSlideshowEditor-readonlyValue pl-2.5">
                  {formatMediaPosition({
                    formatPercentage,
                    position: chapters[selectedChapterIndex].startPosition,
                    duration: playbackDuration
                  })}
                </span>
              </FormItem>
              <FormItem label={t('common:duration')} columns="editor">
                <span className="MediaSlideshowEditor-readonlyValue pl-2.5">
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

MediaSlideshowEditor.propTypes = {
  ...sectionEditorProps
};

export default MediaSlideshowEditor;
