import React, { useState } from 'react';
import ColorSwatches from '../../../color-swatches.tsx';
import { DEFAULT_COLOR_PICKER_WIDTH, DEFAULT_COLOR_SWATCHES } from '../../../../domain/constants.js';
import { Playground, Sample, SampleSection, SampleState, SampleStates, choice, number } from '../sample.tsx';

// Each inner list is a column
const FEW_COLORS = [
  ['#ffd700', '#ff0000', '#228b22'],
  ['#1890ff', '#722ed1', '#000000']
];

function ControlledSwatches({
  colors,
  width,
  initialColor = null
}: {
  colors: string[][];
  width: number;
  initialColor?: string | null;
}) {
  const [color, setColor] = useState<string | null>(initialColor);
  return (
    <div className="flex flex-col gap-2">
      <ColorSwatches colors={colors} width={width} color={color} onChange={setColor} />
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(color)}</span>
    </div>
  );
}

export default function ColorSwatchesSample() {
  return (
    <Sample
      title="ColorSwatches"
      source="src/components/color-swatches.tsx"
      description="the palette of ColorPicker and of the whiteboard's toolbar"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Own colors, nothing chosen">
            <ControlledSwatches colors={FEW_COLORS} width={120} />
          </SampleState>
          <SampleState label="One chosen (given in upper case)">
            <ControlledSwatches colors={FEW_COLORS} width={120} initialColor="#FFD700" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            colors: choice(['default', 'few']),
            width: number(DEFAULT_COLOR_PICKER_WIDTH, { min: 60, step: 10 })
          }}
        >
          {({ colors, width }) => (
            <ControlledSwatches
              colors={colors === 'default' ? DEFAULT_COLOR_SWATCHES : FEW_COLORS}
              width={width}
              initialColor="#1890ff"
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
