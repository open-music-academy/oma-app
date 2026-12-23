import React, { useState } from 'react';
import JsColorPicker from '../../../color-picker.jsx';
import { untyped } from '../widgets/widget-helpers.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

// JavaScript: its inferred props are too narrow (onChange defaults to noop)
const ColorPicker = untyped(JsColorPicker);

const PLACEMENTS = ['bottomLeft', 'bottomCenter', 'bottomRight', 'topLeft', 'topCenter', 'topRight'] as const;

// Each inner list is a column
const FEW_COLORS = [
  ['#ffd700', '#ff0000', '#228b22'],
  ['#1890ff', '#722ed1', '#000000']
];

type ControlledPickerProps = {
  initialColor?: string | null;
  colors?: string[][];
  width?: number;
  placement?: (typeof PLACEMENTS)[number];
  inline?: boolean;
  allowCustomColor?: boolean;
};

function ControlledPicker({ initialColor = '#1890ff', ...props }: ControlledPickerProps) {
  const [color, setColor] = useState<string | null>(initialColor);
  return (
    <div className="flex flex-col items-center gap-2">
      <ColorPicker {...props} aria-label="Color" color={color} onChange={(newColor: string) => setColor(newColor)} />
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(color)}</span>
    </div>
  );
}

function InlinePicker() {
  const [color, setColor] = useState('#ca1515');
  return (
    <div>
      Text color{' '}
      <ColorPicker inline aria-label="Text color" color={color} onChange={(newColor: string) => setColor(newColor)} />{' '}
      in a line
    </div>
  );
}

export default function ColorPickerSample() {
  return (
    <Sample
      title="ColorPicker"
      source="src/components/color-picker.jsx"
      description="OMA's swatch palette; opens on hover, with allowCustomColor on click"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <ControlledPicker />
          </SampleState>
          <SampleState label="Without a color">
            <ControlledPicker initialColor={null} />
          </SampleState>
          <SampleState label="Inline">
            <InlinePicker />
          </SampleState>
          <SampleState label="Custom color (allowCustomColor)">
            <ControlledPicker allowCustomColor initialColor="#8e44ad" />
          </SampleState>
          <SampleState label="Own colors, narrow">
            <ControlledPicker colors={FEW_COLORS} width={120} initialColor="#228b22" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            allowCustomColor: boolean(),
            inline: boolean(),
            placement: choice(PLACEMENTS),
            width: number(382, { min: 60, step: 10 })
          }}
        >
          {values => <ControlledPicker {...values} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
