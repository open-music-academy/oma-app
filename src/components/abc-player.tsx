import abcjs from 'abcjs';
import Logger from '../common/logger.ts';
import slugify from '@sindresorhus/slugify';
import { useTranslation } from 'react-i18next';
import { handleError } from '../ui/error-helper.ts';
import MediaPlayer from './media-player/media-player.tsx';
import { MEDIA_SCREEN_MODE } from '../domain/constants.ts';
import React, { useEffect, useRef, useState } from 'react';
import { useIsMounted, useOnComponentUnmount } from '../ui/hooks.ts';
import { useRunningAudioContext } from './media-player/media-hooks.ts';
import MediaPlayerProgressBar from './media-player/media-player-progress-bar.tsx';
import { hasMoreWordCharactersThanNonWordCharacters } from '../utils/string-utils.ts';
import MediaPlayerControls, { MEDIA_PLAYER_CONTROLS_STATE } from './media-player/media-player-controls.tsx';
import type { TuneObjectArray } from 'abcjs';
import type { MediaPlayerApi } from './media-player/media-player-types.ts';

const logger = new Logger(import.meta.url);

const synthOptions = {
  chordsOff: true,
  soundFontUrl: 'https://educandu.github.io/abcjs-soundfonts/FluidR3_Salamander_GM'
};

const registerUrlForDisposal = (url: string | null) => url && setTimeout(() => URL.revokeObjectURL(url), 1000);

const createDownloadFileName = (renderResult: TuneObjectArray | null) => {
  const songTitleBaseName = slugify(renderResult?.[0]?.metaText?.title || '');
  return songTitleBaseName.length > 3
    && songTitleBaseName.length < 100
    && hasMoreWordCharactersThanNonWordCharacters(songTitleBaseName)
    ? `${songTitleBaseName}.wav`
    : 'generated-audio.wav';
};

const hasMusic = (renderResult: TuneObjectArray | null): renderResult is TuneObjectArray =>
  !!renderResult?.[0].lines.length;

type AbcPlayerProps = {
  // What AbcNotation's onRender gives
  renderResult?: TuneObjectArray | null;
  initialVolume?: number;
};

function AbcPlayer({ renderResult = null, initialVolume = 1 }: AbcPlayerProps) {
  const { t } = useTranslation();
  const isMounted = useIsMounted();
  const mediaPlayerRef = useRef<MediaPlayerApi | null>(null);
  const lastRenderResult = useRef<TuneObjectArray | null>(null);
  const [soundUrl, setSoundUrl] = useState<string | null>(null);
  const [shouldPlayAfterRendering, setShouldPlayAfterRendering] = useState(false);
  const [runningAudioContext, createRunningAudioContext] = useRunningAudioContext();
  const [downloadFileName, setDownloadTitle] = useState(createDownloadFileName(renderResult));

  lastRenderResult.current = renderResult;

  useEffect(() => {
    setShouldPlayAfterRendering(false);
  }, [renderResult]);

  useOnComponentUnmount(() => {
    registerUrlForDisposal(soundUrl);
  });

  useEffect(() => {
    if (!hasMusic(renderResult) || !runningAudioContext || !isMounted) {
      return;
    }

    (async () => {
      const createSynth = new abcjs.synth.CreateSynth();
      try {
        await createSynth.init({
          audioContext: runningAudioContext as unknown as AudioContext,
          visualObj: renderResult[0],
          options: synthOptions
        });
        await createSynth.prime();
        if (renderResult === lastRenderResult.current && isMounted.current) {
          setSoundUrl(oldValue => {
            registerUrlForDisposal(oldValue);
            return createSynth.download();
          });
          setDownloadTitle(createDownloadFileName(renderResult));
        }
      } catch (error) {
        handleError({ message: (error as Error).message, error, logger, t });
      }
    })();
  }, [renderResult, runningAudioContext, isMounted, t]);

  const handlePlayClick = () => {
    setShouldPlayAfterRendering(true);
    createRunningAudioContext();
  };

  const handleMediaPlayerDuration = () => {
    if (shouldPlayAfterRendering) {
      setTimeout(() => mediaPlayerRef.current?.play(), 0);
    }
    setShouldPlayAfterRendering(false);
  };

  let controlsState;
  if (!hasMusic(renderResult)) {
    controlsState = MEDIA_PLAYER_CONTROLS_STATE.disabled;
  } else if (!runningAudioContext) {
    controlsState = MEDIA_PLAYER_CONTROLS_STATE.waiting;
  } else if (!soundUrl) {
    controlsState = MEDIA_PLAYER_CONTROLS_STATE.loading;
  } else {
    controlsState = null;
  }

  if (controlsState) {
    return (
      <div>
        <div className="rounded-md bg-background-light p-[15px]">
          <MediaPlayerProgressBar disabled />
          <MediaPlayerControls
            allowLoop
            allowDownload
            allowPlaybackRate
            state={controlsState}
            volume={initialVolume}
            onPlayClick={handlePlayClick}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <MediaPlayer
        allowLoop
        allowDownload
        allowPlaybackRate
        sourceUrl={soundUrl as string}
        volume={initialVolume}
        mediaPlayerRef={mediaPlayerRef}
        screenMode={MEDIA_SCREEN_MODE.none}
        downloadFileName={downloadFileName}
        onDuration={handleMediaPlayerDuration}
      />
    </div>
  );
}

export default AbcPlayer;
