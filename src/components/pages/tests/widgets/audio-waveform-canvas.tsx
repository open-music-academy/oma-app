import React, { useRef } from 'react';
import { Button } from '../../../ui/button.tsx';
import DimensionsProvider from '../../../dimensions-provider.tsx';
import AudioWaveformCanvas from '../../../../plugins/audio-waveform/audio-waveform-canvas.tsx';
import {
  DEFAULT_WAVEFORM_BACKGROUND_COLOR,
  DEFAULT_WAVEFORM_BASELINE_COLOR,
  DEFAULT_WAVEFORM_PEN_COLOR,
  DEFAULT_WAVEFORM_PEN_WIDTH,
  DEFAULT_WAVEFORM_SMOOTHING
} from '../../../../plugins/audio-waveform/constants.ts';
import { Playground, Sample, boolean, number, text } from '../sample.tsx';
import type { WaveformApi } from '../../../../plugins/audio-waveform/audio-waveform-canvas.tsx';

export default function AudioWaveformCanvasWidget() {
  const apiRef = useRef<WaveformApi | null>(null);
  return (
    <Sample
      title="AudioWaveformCanvas"
      source="src/plugins/audio-waveform/audio-waveform-canvas.tsx"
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
                {({ containerWidth }) => (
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
