import { CHAPTER_TYPE } from './constants.ts';
import { cssUrl } from '../../utils/css-utils.ts';
import Markdown from '../../components/markdown.tsx';
import { preloadImage } from '../../utils/image-utils.ts';
import ClientConfig from '../../bootstrap/client-config.js';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import React, { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { MEDIA_ASPECT_RATIO, MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { MediaSlideshowContent } from './media-slideshow-info.tsx';
import type { MediaPlayerApi } from '../../components/media-player/media-player-types.ts';

function MediaSlideshowDisplay({ content }: SectionDisplayProps<MediaSlideshowContent>) {
  const { playbackRange, copyrightNotice, width, initialVolume, chapters } = content;

  const mediaPlayerRef = useRef<MediaPlayerApi | null>(null);
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const [playingChapterIndex, setPlayingChapterIndex] = useState(0);

  const sourceUrl = getAccessibleUrl({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const playerParts = useMemo(() => chapters.map(chapter => ({ startPosition: chapter.startPosition })), [chapters]);
  const canRenderMediaPlayer = !!sourceUrl;

  useEffect(() => {
    (async () => {
      const imageUrls = chapters
        .map(chapter => getAccessibleUrl({ url: chapter.image.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl }))
        .filter(url => url);
      await Promise.all(imageUrls.map(url => preloadImage(url)));
    })();
  }, [clientConfig.cdnRootUrl, chapters]);

  const handlePlayingPartIndexChange = (partIndex: number) => {
    setPlayingChapterIndex(Math.max(partIndex, 0));
  };

  const renderPlayingChapterImage = () => {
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

  const renderPlayingChapterText = () => {
    return (
      <div className="grid size-full items-center justify-center justify-items-stretch overflow-auto bg-background-light p-content">
        <Markdown>{chapters[playingChapterIndex].text}</Markdown>
      </div>
    );
  };

  const renderPlayingChapter = () => {
    return chapters[playingChapterIndex].type === CHAPTER_TYPE.image
      ? renderPlayingChapterImage()
      : renderPlayingChapterText();
  };

  const allowDownload = isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  return (
    <div>
      <div className={`${contentWidthClassName(width || 100)} relative mx-auto my-0`}>
        {!!canRenderMediaPlayer && (
          <Fragment>
            <MediaPlayer
              allowDownload={allowDownload}
              allowFullscreen
              allowLoop
              allowMediaInfo
              allowPlaybackRate
              aspectRatio={MEDIA_ASPECT_RATIO.sixteenToNine}
              customScreenOverlay={renderPlayingChapter()}
              initialVolume={initialVolume}
              mediaPlayerRef={mediaPlayerRef}
              parts={playerParts}
              playbackRange={playbackRange}
              screenMode={MEDIA_SCREEN_MODE.audio}
              sourceUrl={sourceUrl}
              onPlayingPartIndexChange={handlePlayingPartIndexChange}
            />
            <CopyrightNotice value={copyrightNotice} />
          </Fragment>
        )}
        {chapters[playingChapterIndex].type === CHAPTER_TYPE.image && (
          <CopyrightNotice value={chapters[playingChapterIndex].image.copyrightNotice} />
        )}
      </div>
    </div>
  );
}

export default MediaSlideshowDisplay;
