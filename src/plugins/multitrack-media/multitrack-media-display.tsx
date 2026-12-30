import React, { Fragment, useMemo } from 'react';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import { MULTITRACK_PLAYER_TYPE } from '../../domain/constants.ts';
import DefaultMultitrackMediaPlayer from '../../components/media-player/default-multitrack-media-player.tsx';
import PreciseMultitrackMediaPlayer from '../../components/media-player/precise-multitrack-media-player.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { MultitrackMediaContent } from './multitrack-media-utils.ts';

function MultitrackMediaDisplay({ content }: SectionDisplayProps<MultitrackMediaContent>) {
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };

  const { multitrackPlayerType, tracks, volumePresets, showVideo, aspectRatio, posterImage, width, initialVolume } =
    content;

  const sources = useMemo(() => {
    return tracks.map(track => ({
      ...track,
      sourceUrl: getAccessibleUrl({ url: track.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
    }));
  }, [tracks, clientConfig]);

  const combinedCopyrightNotice = tracks
    .map(track => track.copyrightNotice)
    .filter(text => !!text)
    .join('\n\n');

  const canRenderMediaPlayer = tracks.every(track => track.sourceUrl);

  return (
    <div>
      <div className={`${contentWidthClassName(width || 100)} mx-auto my-0`}>
        {!!canRenderMediaPlayer && (
          <Fragment>
            {multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default && (
              <DefaultMultitrackMediaPlayer
                allowFullscreen
                allowLoop
                allowPlaybackRate
                aspectRatio={aspectRatio}
                initialVolume={initialVolume}
                posterImageUrl={getAccessibleUrl({ url: posterImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
                showTrackMixer
                showVideo={showVideo}
                sources={sources}
                volumePresets={volumePresets}
              />
            )}
            {multitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise && (
              <PreciseMultitrackMediaPlayer
                allowLoop
                initialVolume={initialVolume}
                showTrackMixer
                sources={sources}
                volumePresets={volumePresets}
              />
            )}
            <CopyrightNotice value={combinedCopyrightNotice} />
          </Fragment>
        )}
      </div>
    </div>
  );
}

export default MultitrackMediaDisplay;
