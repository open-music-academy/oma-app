import React, { useRef } from 'react';
import { Button } from '../../../ui/button.tsx';
import JsDimensionsProvider from '../../../dimensions-provider.jsx';
import JsAudioWaveformCanvas from '../../../../plugins/audio-waveform/audio-waveform-canvas.jsx';
import {
  DEFAULT_WAVEFORM_BACKGROUND_COLOR,
  DEFAULT_WAVEFORM_BASELINE_COLOR,
  DEFAULT_WAVEFORM_PEN_COLOR,
  DEFAULT_WAVEFORM_PEN_WIDTH,
  DEFAULT_WAVEFORM_SMOOTHING
} from '../../../../plugins/audio-waveform/constants.js';
import { untyped } from './widget-helpers.tsx';
import { Playground, Sample, boolean, number, text } from '../sample.tsx';

const DimensionsProvider = untyped(JsDimensionsProvider);
const AudioWaveformCanvas = untyped(JsAudioWaveformCanvas);

type CanvasApi = { clear: () => void };

export default function AudioWaveformCanvasWidget() {
  const apiRef = useRef<CanvasApi | null>(null);
  return (
    <Sample
      title="AudioWaveformCanvas"
      source="src/plugins/audio-waveform/audio-waveform-canvas.jsx"
      description="draw a waveform with the mouse"
    >
      <Playground
        controls={{
          penWidth: number(DEFAULT_WAVEFORM_PEN_WIDTH, { min: 1, max: 5, step: 1 }),
          smoothing: boolean(DEFAULT_WAVEFORM_SMOOTHING),
          penColor: text(DEFAULT_WAVEFORM_PEN_COLOR),
          baselineColor: text(DEFAULT_WAVEFORM_BASELINE_COLOR),
          backgroundColor: text(DEFAULT_WAVEFORM_BACKGROUND_COLOR)
        }}
      >
        {values => (
          <div className="flex w-full flex-col items-start gap-3">
            <Button variant="outline" onClick={() => apiRef.current?.clear()}>
              Clear
            </Button>
            <div className="w-full border border-border">
              <DimensionsProvider>
                {({ containerWidth }: { containerWidth: number }) => (
                  <AudioWaveformCanvas
                    apiRef={apiRef}
                    width={containerWidth}
                    height={Math.round(containerWidth / 2.5)}
                    {...values}
                  />
                )}
              </DimensionsProvider>
            </div>
          </div>
        )}
      </Playground>
    </Sample>
  );
}
