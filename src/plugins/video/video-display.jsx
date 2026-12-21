import React from 'react';
import ClientConfig from '../../bootstrap/client-config.js';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function VideoDisplay({ content }) {
  const clientConfig = useService(ClientConfig);

  const url = getAccessibleUrl({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const allowDownload = isInternalSourceType({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const posterImageUrl = getAccessibleUrl({ url: content.posterImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  return (
    <div className="VideoDisplay">
      <div className={`VideoDisplay-content mx-auto my-0 ${contentWidthClassName(content.width || 100)}`}>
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

VideoDisplay.propTypes = {
  ...sectionDisplayProps
};

export default VideoDisplay;
