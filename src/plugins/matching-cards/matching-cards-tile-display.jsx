import { Button } from '../../components/ui/button.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useIsMounted } from '../../ui/hooks.js';
import Markdown from '../../components/markdown.jsx';
import { IconSquareFilled } from '../../components/icons/icons.tsx';
import { isTouchDevice } from '../../ui/browser-helper.js';
import React, { useEffect, useRef, useState } from 'react';
import ClientConfig from '../../bootstrap/client-config.js';
import { analyzeMediaUrl } from '../../utils/media-utils.js';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import { useService } from '../../components/container-context.js';
import PlayIcon from '../../components/icons/media-player/play-icon.jsx';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import { MEDIA_SCREEN_MODE, RESOURCE_TYPE } from '../../domain/constants.js';
import { noop } from '../../utils/noop.ts';

const DEFAULT_MATCHING_CARDS_TILE_DISPLAY_PLAYBACK_RANGE = [0, 1];

function MatchingCardsTileDisplay({
  text = '',
  sourceUrl = '',
  playbackRange = DEFAULT_MATCHING_CARDS_TILE_DISPLAY_PLAYBACK_RANGE,
  playMedia = false,
  canTogglePlayMedia = false,
  onTogglePlayMedia = noop
}) {
  const mediaPlayerRef = useRef();
  const isMounted = useIsMounted();
  const timeoutToPlayMedia = useRef();
  const hasPlayedAtLeastOnce = useRef(false);
  const clientConfig = useService(ClientConfig);
  const [isMediaReady, setIsMediaReady] = useState(false);

  const accessibleUrl = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const { resourceType } = sourceUrl ? analyzeMediaUrl(sourceUrl) : { resourceType: RESOURCE_TYPE.none };

  const handleMediaReady = () => {
    setIsMediaReady(true);
  };

  const handleMediaControlClick = event => {
    if (hasPlayedAtLeastOnce.current) {
      mediaPlayerRef.current.seekToTimecode(0);
    }
    onTogglePlayMedia(event);
  };

  useEffect(() => {
    clearTimeout(timeoutToPlayMedia.current);
    timeoutToPlayMedia.current = null;

    if (isMediaReady && isMounted.current) {
      if (!playMedia) {
        mediaPlayerRef.current.pause();
        return;
      }

      if (hasPlayedAtLeastOnce.current) {
        mediaPlayerRef.current.seekToTimecode(0);
      }

      timeoutToPlayMedia.current = setTimeout(() => {
        if (isMounted.current && playMedia) {
          mediaPlayerRef.current.play();
          hasPlayedAtLeastOnce.current = true;
        }
      }, 500);
    }
  }, [mediaPlayerRef, hasPlayedAtLeastOnce, isMediaReady, playMedia, isMounted]);

  const renderMediaPlayer = screenMode => {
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
        return <img className="MatchingCardsTileDisplay-image max-w-full" src={accessibleUrl} />;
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
      'MatchingCardsTileDisplay-mediaControlBar',
      'h-[30px] w-full justify-center bg-[#e3e3e3] p-[3px]',
      isVisible ? 'is-visible flex' : 'hidden',
      '[.MatchingCardsTileDisplay-surfaceOverlay:hover>&]:flex!'
    );

    return (
      <div className={classes}>
        <Button
          variant="outline"
          size="icon-sm"
          className="flex! items-center justify-center"
          onClick={handleMediaControlClick}
        >
          {playMedia ? <IconSquareFilled /> : <PlayIcon />}
        </Button>
      </div>
    );
  };

  return (
    <div className="MatchingCardsTileDisplay">
      <div>
        {!!text && (
          <div className="MatchingCardsTileDisplay-markdown flex justify-center p-2 text-center phone:text-(length:--oma-font-size-sm)">
            <Markdown>{text}</Markdown>
          </div>
        )}
        {!!accessibleUrl && renderMedia()}
      </div>
      <div className="MatchingCardsTileDisplay-surfaceOverlay absolute inset-0 flex items-end">
        {!!canTogglePlayMedia && renderMediaControlBar()}
      </div>
    </div>
  );
}

MatchingCardsTileDisplay.propTypes = {
  canTogglePlayMedia: PropTypes.bool,
  onTogglePlayMedia: PropTypes.func,
  playbackRange: PropTypes.arrayOf(PropTypes.number),
  playMedia: PropTypes.bool,
  sourceUrl: PropTypes.string,
  text: PropTypes.string
};

export default MatchingCardsTileDisplay;
