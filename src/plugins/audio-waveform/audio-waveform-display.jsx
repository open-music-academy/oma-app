import { Button } from '../../components/ui/button.tsx';
import classNames from 'classnames';
import { DISPLAY_MODE } from './constants.js';
import { useTranslation } from 'react-i18next';
import React, { Fragment, useRef, useState } from 'react';
import ClientConfig from '../../bootstrap/client-config.js';
import AudioWaveformCanvas from './audio-waveform-canvas.jsx';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import { useService } from '../../components/container-context.js';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import DimensionsProvider from '../../components/dimensions-provider.jsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function AudioWaveformDisplay({ content }) {
  const waveformApiRef = useRef();
  const { t } = useTranslation('audioWaveform');
  const clientConfig = useService(ClientConfig);
  const [isResolved, setIsResolved] = useState(false);

  const { sourceUrl, width, displayMode, interactivityConfig } = content;
  const { penColor, baselineColor, backgroundColor, opacityWhenResolved } = interactivityConfig;

  const url = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  const isImageHidden = displayMode === DISPLAY_MODE.interactive && !isResolved;
  const imageClasses = classNames(
    'AudioWaveformDisplay-image block max-w-full',
    isImageHidden
      ? 'AudioWaveformDisplay-image--hidden invisible opacity-0 [transition:opacity_300ms_ease,visibility_300ms_step-end]'
      : 'visible opacity-100 [transition:opacity_300ms_ease,visibility_300ms_step-start]'
  );

  const isUserLayerActive = displayMode === DISPLAY_MODE.interactive;
  const userLayerClasses = classNames(
    'AudioWaveformDisplay-userLayer absolute top-0 left-0',
    isUserLayerActive ? 'AudioWaveformDisplay-userLayer--active block [transition:opacity_300ms_ease]' : 'hidden'
  );

  const userLayerOpacity = isResolved ? opacityWhenResolved : 1;

  const handleToggleResolutionClick = () => {
    setIsResolved(oldValue => !oldValue);
  };

  const handleResetClick = () => {
    setIsResolved(false);
    waveformApiRef.current.clear();
  };

  return (
    <div className="AudioWaveformDisplay">
      <div className={`AudioWaveformDisplay-dimensionsWrapper relative mx-auto my-0 ${contentWidthClassName(width)}`}>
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
        <div
          className={`AudioWaveformDisplay-controls mx-auto mt-control-wide mb-0 flex justify-between ${contentWidthClassName(width)}`}
        >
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

AudioWaveformDisplay.propTypes = {
  ...sectionDisplayProps
};

export default AudioWaveformDisplay;
