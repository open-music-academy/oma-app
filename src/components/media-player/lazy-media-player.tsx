import Logger from '../../common/logger.ts';
import { useTranslation } from 'react-i18next';
import { handleError } from '../../ui/error-helper.js';
import React, { useEffect, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { MediaPlayerProps } from './media-player.tsx';

const logger = new Logger(import.meta.url);

let LoadedMediaPlayer: ComponentType<MediaPlayerProps> | null = null;

type LazyMediaPlayerProps = Omit<MediaPlayerProps, 'mediaPlayerRef'> & {
  // Takes the player's place until its code is loaded
  placeholder?: ReactNode;
};

// A MediaPlayer for pages that show one only sometimes. Its code (with plyr) is loaded when it is rendered for the first
// time, not when the user presses play: browsers only allow sound right after a click. The displays of plugins use the
// MediaPlayer directly, because they are loaded on demand themselves.
export default function LazyMediaPlayer({ placeholder = null, ...playerProps }: LazyMediaPlayerProps) {
  const { t } = useTranslation();
  const [Player, setPlayer] = useState<ComponentType<MediaPlayerProps> | null>(() => LoadedMediaPlayer);

  const handleLoadingErrorRef = useRef<(error: unknown) => void>(null);
  useEffect(() => {
    handleLoadingErrorRef.current = error => handleError({ message: null, error, logger, t });
  });

  useEffect(() => {
    if (Player) {
      return () => {};
    }

    let isCancelled = false;
    import('./media-player.tsx').then(
      module => {
        LoadedMediaPlayer = module.default as ComponentType<MediaPlayerProps>;
        !isCancelled && setPlayer(() => LoadedMediaPlayer);
      },
      error => !isCancelled && handleLoadingErrorRef.current?.(error)
    );

    return () => {
      isCancelled = true;
    };
  }, [Player]);

  return Player ? <Player {...playerProps} /> : placeholder;
}
