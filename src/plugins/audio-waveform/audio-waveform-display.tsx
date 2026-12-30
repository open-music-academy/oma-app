import { Button } from '../../components/ui/button.tsx';
import { cn } from 'cn';
import { DISPLAY_MODE } from './constants.ts';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useRef, useState } from 'react';
import ClientConfig from '../../bootstrap/client-config.ts';
import AudioWaveformCanvas from './audio-waveform-canvas.tsx';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.ts';
import DimensionsProvider from '../../components/dimensions-provider.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { AudioWaveformContent } from './audio-waveform-info.tsx';
import type { WaveformApi } from './audio-waveform-canvas.tsx';

function AudioWaveformDisplay({ content }: SectionDisplayProps<AudioWaveformContent>) {
  const waveformApiRef = useRef<WaveformApi | null>(null);
  const { t } = useTranslation('audioWaveform');
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const [isResolved, setIsResolved] = useState(false);

  const { sourceUrl, width, displayMode, interactivityConfig } = content;
  const { penColor, baselineColor, backgroundColor, opacityWhenResolved } = interactivityConfig;

  const url = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  const isImageHidden = displayMode === DISPLAY_MODE.interactive && !isResolved;
  const imageClasses = cn(
    'block max-w-full',
    isImageHidden
      ? 'invisible opacity-0 [transition:opacity_300ms_ease,visibility_300ms_step-end]'
      : 'visible opacity-100 [transition:opacity_300ms_ease,visibility_300ms_step-start]'
  );

  const isUserLayerActive = displayMode === DISPLAY_MODE.interactive;
  const userLayerClasses = cn(
    'absolute top-0 left-0',
    isUserLayerActive ? 'block [transition:opacity_300ms_ease]' : 'hidden'
  );

  const userLayerOpacity = isResolved ? opacityWhenResolved : 1;

  const handleToggleResolutionClick = () => {
    setIsResolved(oldValue => !oldValue);
  };

  const handleResetClick = () => {
    setIsResolved(false);
    waveformApiRef.current?.clear();
  };

  return (
    <div>
      <div className={`relative mx-auto my-0 ${contentWidthClassName(width)}`}>
        <DimensionsProvider>
          {({ containerHeight, containerWidth }) => (
            <Fragment>
              <img className={imageClasses} src={url} />
              <div className={userLayerClasses} style={{ opacity: userLayerOpacity }}>
                <AudioWaveformCanvas
                  apiRef={waveformApiRef}
                  width={containerWidth}
                  height={containerHeight}
                  penColor={penColor}
                  baselineColor={baselineColor}
                  backgroundColor={backgroundColor}
                />
              </div>
            </Fragment>
          )}
        </DimensionsProvider>
      </div>
      {displayMode === DISPLAY_MODE.interactive && (
        <div className={`mx-auto mt-control-wide mb-0 flex justify-between ${contentWidthClassName(width)}`}>
          <Button variant="outline" onClick={handleResetClick}>
            {t('common:reset')}
          </Button>
          <Button variant="outline" onClick={handleToggleResolutionClick}>
            {t(isResolved ? 'hideResolution' : 'showResolution')}
          </Button>
        </div>
      )}
    </div>
  );
}

export default AudioWaveformDisplay;
