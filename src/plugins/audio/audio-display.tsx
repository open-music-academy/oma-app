import React from 'react';
import ClientConfig from '../../bootstrap/client-config.ts';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { AudioContent } from './audio-info.tsx';

function AudioDisplay({ content }: SectionDisplayProps<AudioContent>) {
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };

  const url = getAccessibleUrl({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const allowDownload = isInternalSourceType({ url: content.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(content.width)}`}>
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

export default AudioDisplay;
