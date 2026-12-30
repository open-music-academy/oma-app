import { Button } from '../../components/ui/button.tsx';
import classNames from 'classnames';
import { useIsMounted } from '../../ui/hooks.js';
import Markdown from '../../components/markdown.tsx';
import { IconSquareFilled } from '../../components/icons/icons.tsx';
import { isTouchDevice } from '../../ui/browser-helper.js';
import React, { useEffect, useRef, useState } from 'react';
import ClientConfig from '../../bootstrap/client-config.js';
import { analyzeMediaUrl } from '../../utils/media-utils.js';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.js';
import PlayIcon from '../../components/icons/media-player/play-icon.jsx';
import JsMediaPlayer from '../../components/media-player/media-player.jsx';
import { MEDIA_SCREEN_MODE, RESOURCE_TYPE } from '../../domain/constants.js';
import { noop } from '../../utils/noop.ts';
import type { ComponentType, MouseEvent, ReactNode, RefObject } from 'react';

type MediaPlayerApi = { play: () => void; pause: () => void; seekToTimecode: (timecode: number) => void };

// The media player is JavaScript (its inferred props are too narrow)
const MediaPlayer = JsMediaPlayer as unknown as ComponentType<{
  clickToPlay: boolean;
  screenMode: string;
  sourceUrl: string;
  renderControls: () => ReactNode;
  playbackRange: number[];
  renderProgressBar: () => ReactNode;
  mediaPlayerRef: RefObject<MediaPlayerApi | null>;
  onReady: () => void;
}>;

const DEFAULT_MATCHING_CARDS_TILE_DISPLAY_PLAYBACK_RANGE = [0, 1];

type MatchingCardsTileDisplayProps = {
  text?: string;
  sourceUrl?: string;
  playbackRange?: number[];
  playMedia?: boolean;
  canTogglePlayMedia?: boolean;
  onTogglePlayMedia?: (event: MouseEvent) => void;
};

function MatchingCardsTileDisplay({
  text = '',
  sourceUrl = '',
  playbackRange = DEFAULT_MATCHING_CARDS_TILE_DISPLAY_PLAYBACK_RANGE,
  playMedia = false,
  canTogglePlayMedia = false,
  onTogglePlayMedia = noop
}: MatchingCardsTileDisplayProps) {
  const mediaPlayerRef = useRef<MediaPlayerApi>(null);
  const isMounted = useIsMounted();
  const timeoutToPlayMedia = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hasPlayedAtLeastOnce = useRef(false);
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const [isMediaReady, setIsMediaReady] = useState(false);

  const accessibleUrl = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const { resourceType } = sourceUrl ? analyzeMediaUrl(sourceUrl) : { resourceType: RESOURCE_TYPE.none };

  const handleMediaReady = () => {
    setIsMediaReady(true);
  };

  const handleMediaControlClick = (event: MouseEvent) => {
    if (hasPlayedAtLeastOnce.current) {
      mediaPlayerRef.current?.seekToTimecode(0);
    }
    onTogglePlayMedia(event);
  };

  useEffect(() => {
    clearTimeout(timeoutToPlayMedia.current);
    timeoutToPlayMedia.current = undefined;

    if (isMediaReady && isMounted.current) {
      if (!playMedia) {
        mediaPlayerRef.current?.pause();
        return;
      }

      if (hasPlayedAtLeastOnce.current) {
        mediaPlayerRef.current?.seekToTimecode(0);
      }

      timeoutToPlayMedia.current = setTimeout(() => {
        if (isMounted.current && playMedia) {
          mediaPlayerRef.current?.play();
          hasPlayedAtLeastOnce.current = true;
        }
      }, 500);
    }
  }, [mediaPlayerRef, hasPlayedAtLeastOnce, isMediaReady, playMedia, isMounted]);

  const renderMediaPlayer = (screenMode: string) => {
    return (
      <MediaPlayer
        clickToPlay={false}
        screenMode={screenMode}
        sourceUrl={accessibleUrl}
        renderControls={() => null}
        playbackRange={playbackRange}
        renderProgressBar={() => null}
        mediaPlayerRef={mediaPlayerRef}
        onReady={handleMediaReady}
      />
    );
  };

  const renderMedia = () => {
    switch (resourceType) {
      case RESOURCE_TYPE.audio:
        return renderMediaPlayer(MEDIA_SCREEN_MODE.audio);
      case RESOURCE_TYPE.video:
        return renderMediaPlayer(MEDIA_SCREEN_MODE.video);
      case RESOURCE_TYPE.image:
        return <img className="max-w-full" src={accessibleUrl} />;
      default:
        return null;
    }
  };

  const renderMediaControlBar = () => {
    if (resourceType !== RESOURCE_TYPE.audio && resourceType !== RESOURCE_TYPE.video) {
      return null;
    }

    const isVisible = isTouchDevice() || !!playMedia;
    const classes = classNames(
      'h-[30px] w-full justify-center bg-[#e3e3e3] p-[3px]',
      isVisible ? 'flex' : 'hidden',
      'group-[:hover]/overlay:flex'
    );

    return (
      <div className={classes}>
        <Button
          variant="outline"
          size="icon-sm"
          className="flex items-center justify-center"
          onClick={handleMediaControlClick}
        >
          {playMedia ? <IconSquareFilled /> : <PlayIcon />}
        </Button>
      </div>
    );
  };

  return (
    <div>
      <div>
        {!!text && (
          <div className="flex justify-center p-2 text-center phone:text-(length:--oma-font-size-sm)">
            <Markdown>{text}</Markdown>
          </div>
        )}
        {!!accessibleUrl && renderMedia()}
      </div>
      <div className="group/overlay absolute inset-0 flex items-end">
        {!!canTogglePlayMedia && renderMediaControlBar()}
      </div>
    </div>
  );
}

export default MatchingCardsTileDisplay;
