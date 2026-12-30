import { useIsMounted } from '../../ui/hooks.ts';
import Markdown from '../../components/markdown.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import React, { Fragment, useEffect, useState } from 'react';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import { MEDIA_SCREEN_MODE, MULTITRACK_PLAYER_TYPE } from '../../domain/constants.ts';
import DefaultMultitrackMediaPlayer from '../../components/media-player/default-multitrack-media-player.tsx';
import PreciseMultitrackMediaPlayer from '../../components/media-player/precise-multitrack-media-player.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { CombinedMultitrackMediaContent } from './combined-multitrack-media-utils.ts';

function CombinedMultitrackMediaDisplay({ content }: SectionDisplayProps<CombinedMultitrackMediaContent>) {
  const isMounted = useIsMounted();
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };

  const { note, width, player1, player2 } = content;
  const [canRenderMediaPlayers, setCanRenderMediaPlayers] = useState(false);
  const [combinedCopyrightNotice, setCombinedCopyrightNotice] = useState('');

  useEffect(() => {
    const allTracks = [player1.track, ...player2.tracks];
    setCanRenderMediaPlayers(isMounted && allTracks.every(track => track.sourceUrl));
    setCombinedCopyrightNotice(
      allTracks
        .map(track => track.copyrightNotice)
        .filter(text => !!text)
        .join('\n\n')
    );
  }, [player1, player2, isMounted]);

  const player1Source = getAccessibleUrl({ url: player1.track.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const player2Sources = player2.tracks.map(track => ({
    ...track,
    sourceUrl: getAccessibleUrl({ url: track.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
  }));
  const posterImageUrl = getAccessibleUrl({ url: player1.posterImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(width || 100)}`}>
        {!!canRenderMediaPlayers && !!isMounted && (
          <Fragment>
            <MediaPlayer
              allowFullscreen
              boxedUnderPlayerContent
              screenMode={player1.showVideo ? MEDIA_SCREEN_MODE.video : MEDIA_SCREEN_MODE.none}
              aspectRatio={player1.aspectRatio}
              initialVolume={player1.initialVolume}
              playbackRange={player1.track.playbackRange}
              posterImageUrl={posterImageUrl}
              sourceUrl={player1Source}
              customUnderControlsContent={
                <Fragment>
                  {!!note && (
                    <div className="pt-[25px] pb-2.5">
                      <Markdown inline>{note}</Markdown>
                    </div>
                  )}
                  <div role="group" aria-label="Player 2">
                    {player2.multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default && (
                      <DefaultMultitrackMediaPlayer
                        embedded
                        initialVolume={player2.initialVolume}
                        showTrackMixer
                        sources={player2Sources}
                        volumePresets={player2.volumePresets}
                      />
                    )}
                    {player2.multitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise && (
                      <PreciseMultitrackMediaPlayer
                        embedded
                        allowLoop
                        initialVolume={player2.initialVolume}
                        showTrackMixer
                        sources={player2Sources}
                        volumePresets={player2.volumePresets}
                      />
                    )}
                  </div>
                </Fragment>
              }
            />

            <CopyrightNotice value={combinedCopyrightNotice} />
          </Fragment>
        )}
      </div>
    </div>
  );
}

export default CombinedMultitrackMediaDisplay;
