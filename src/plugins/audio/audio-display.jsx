import React from 'react';
import ClientConfig from '../../bootstrap/client-config.js';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.js';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function AudioDisplay({ content }) {
  const clientConfig = useService(ClientConfig);

  const url = getAccessibleUrl({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const allowDownload = isInternalSourceType({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  return (
    <div className="AudioDisplay">
      <div className={`AudioDisplay-content mx-auto my-0 ${contentWidthClassName(content.width)}`}>
        {!!url && (
          <MediaPlayer
            allowDownload={allowDownload}
            allowLoop
            allowMediaInfo
            allowPlaybackRate
            initialVolume={content.initialVolume}
            playbackRange={content.playbackRange}
            screenMode={MEDIA_SCREEN_MODE.none}
            sourceUrl={url}
          />
        )}
        <CopyrightNotice value={content.copyrightNotice} />
      </div>
    </div>
  );
}

AudioDisplay.propTypes = {
  ...sectionDisplayProps
};

export default AudioDisplay;
