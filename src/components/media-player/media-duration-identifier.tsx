import Plyr from 'plyr';
import { useStableCallback } from '../../ui/hooks.ts';
import { memoAndTransformProps } from '../../ui/react-helper.tsx';
import { isYoutubeSourceType } from '../../utils/source-utils.ts';
import React, { useCallback, useEffect, useRef, useState } from 'react';

type MediaDurationIdentifierProps = {
  sourceUrl?: string;
  onDuration: (durationInMilliseconds: number) => void;
  onReady?: () => void;
};

function MediaDurationIdentifier({ sourceUrl = '', onDuration }: MediaDurationIdentifierProps) {
  const plyrRef = useRef<HTMLVideoElement>(null);

  const [player, setPlayer] = useState<Plyr | null>(null);

  useEffect(() => {
    const playerInstance = new Plyr(plyrRef.current!, {
      controls: [],
      clickToPlay: true,
      loadSprite: false,
      blankVideo: '',
      fullscreen: { enabled: false, fallback: false }
    });
    setPlayer(playerInstance);
  }, [plyrRef]);

  useEffect(() => {
    if (player) {
      player.source = {
        type: 'video',
        sources: [{ src: sourceUrl, provider: isYoutubeSourceType(sourceUrl) ? 'youtube' : 'html5' }]
      };
    }
  }, [player, sourceUrl]);

  const handleDuration = useCallback(() => {
    if (player!.duration) {
      const durationInMs = player!.duration * 1000;
      onDuration(durationInMs);
    }
  }, [player, onDuration]);

  useEffect(() => {
    if (player) {
      player.once('loadedmetadata', handleDuration);
      player.once('ready', handleDuration);
    }
  }, [player, handleDuration]);

  if (!sourceUrl) {
    return null;
  }

  return (
    <div>
      <video ref={plyrRef} />
    </div>
  );
}

export default memoAndTransformProps(MediaDurationIdentifier, ({ onReady, ...rest }) => ({
  onReady: useStableCallback(onReady),
  ...rest
}));
