import React from 'react';
import ClientConfig from '../../bootstrap/client-config.ts';
import { useService } from '../../components/container-context.ts';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { VideoContent } from './video-info.tsx';

function VideoDisplay({ content }: SectionDisplayProps<VideoContent>) {
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };

  const url = getAccessibleUrl({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const allowDownload = isInternalSourceType({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const posterImageUrl = getAccessibleUrl({ url: content.posterImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(content.width || 100)}`}>
        {!!url && (
          <MediaPlayer
            allowDownload={allowDownload}
            allowFullscreen
            allowLoop
            allowMediaInfo
            allowPlaybackRate
            aspectRatio={content.aspectRatio}
            initialVolume={content.initialVolume}
            playbackRange={content.playbackRange}
            posterImageUrl={posterImageUrl}
            sourceUrl={url}
          />
        )}
        <CopyrightNotice value={content.copyrightNotice} />
      </div>
    </div>
  );
}

export default VideoDisplay;
