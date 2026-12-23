import React, { useState } from 'react';
import { InputNumber } from '../../../input-number.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

const SIZES = ['small', 'middle', 'large'] as const;

type ControlledInputNumberProps = {
  min: number;
  max: number;
  step: number;
  precision: number;
  size: (typeof SIZES)[number];
  disabled: boolean;
  addonAfter: boolean;
};

function ControlledInputNumber({ precision, addonAfter, ...props }: ControlledInputNumberProps) {
  const [value, setValue] = useState<number | null>(120);
  return (
    <div className="flex flex-col items-center gap-2">
      <InputNumber
        {...props}
        aria-label="Tempo"
        precision={precision < 0 ? undefined : precision}
        addonAfter={addonAfter ? 'BPM' : undefined}
        value={value}
        onChange={setValue}
      />
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(value)}</span>
    </div>
  );
}

export default function InputNumberSample() {
  return (
    <Sample
      title="InputNumber"
      source="src/components/input-number.tsx"
      description="antd's InputNumber: the value is clamped and rounded on blur"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <InputNumber aria-label="Bars" defaultValue={8} />
            <InputNumber aria-label="Bars" placeholder="Bars" />
          </SampleState>
          <SampleState label="Min 1, max 12">
            <InputNumber aria-label="Semitones" min={1} max={12} defaultValue={7} />
          </SampleState>
          <SampleState label="Step 0.25, precision 2">
            <InputNumber aria-label="Seconds" step={0.25} precision={2} defaultValue={1.5} />
          </SampleState>
          <SampleState label="Disabled, read only">
            <InputNumber aria-label="Disabled" defaultValue={4} disabled />
            <InputNumber aria-label="Read only" defaultValue={4} readOnly />
          </SampleState>
          <SampleState label="Error">
            <InputNumber aria-label="Bars" defaultValue={-1} aria-invalid />
          </SampleState>
          <SampleState label="Sizes">
            {SIZES.map(size => (
              <InputNumber key={size} aria-label={size} size={size} defaultValue={3} />
            ))}
          </SampleState>
          <SampleState label="With an addon">
            <InputNumber aria-label="Tempo" addonAfter="BPM" defaultValue={96} min={20} max={300} />
          </SampleState>
          <SampleState label="Formatter and parser">
            <InputNumber
              aria-label="Volume"
              className="w-28"
              min={0}
              max={100}
              defaultValue={80}
              formatter={value => `${value} %`}
              parser={displayValue => displayValue.replace(/\s?%/, '')}
            />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            min: number(20),
            max: number(300),
            step: number(1, { min: 0.01 }),
            precision: number(-1, { min: -1, max: 4 }),
            size: choice(SIZES, 'middle'),
            disabled: boolean(),
            addonAfter: boolean()
          }}
        >
          {values => <ControlledInputNumber {...values} />}
        </Playground>
        <p className="text-xs text-foreground-secondary">A precision of -1 leaves it out.</p>
      </SampleSection>
    </Sample>
  );
}
