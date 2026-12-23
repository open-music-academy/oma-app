import React, { useState } from 'react';
import { Slider } from '../../../slider.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, number } from '../sample.tsx';

const DYNAMICS = { 0: 'pp', 25: 'p', 50: 'mf', 75: 'f', 100: 'ff' };

const PERCENT_TOOLTIP = { formatter: (value: number) => `${value} %` };
const HIDDEN_TOOLTIP = { formatter: null };

type ControlledSliderProps = {
  min: number;
  max: number;
  step: number;
  range: boolean;
  marks: boolean;
  dots: boolean;
  disabled: boolean;
};

// The value's shape changes with `range`, so the playground starts a new slider for it (key)
function ControlledSlider({ min, max, step, range, marks, dots, disabled }: ControlledSliderProps) {
  const [value, setValue] = useState<number | number[]>(range ? [min, max] : min);
  const [completedValue, setCompletedValue] = useState<number | number[] | null>(null);
  return (
    <div className="flex w-full flex-col gap-2">
      <Slider
        aria-label="Volume"
        min={min}
        max={max}
        step={step}
        range={range}
        marks={marks ? DYNAMICS : undefined}
        dots={dots}
        disabled={disabled}
        value={value}
        onChange={setValue}
        onChangeComplete={setCompletedValue}
      />
      <span className="text-xs text-foreground-secondary">
        Value: {JSON.stringify(value)} · Completed: {JSON.stringify(completedValue)}
      </span>
    </div>
  );
}

export default function SliderSample() {
  return (
    <Sample title="Slider" source="src/components/slider.tsx" description="antd's Slider on Radix's slider">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <Slider className="w-full" aria-label="Volume" defaultValue={30} />
          </SampleState>
          <SampleState label="Range">
            <Slider className="w-full" aria-label="Bars" range defaultValue={[20, 60]} />
          </SampleState>
          <SampleState label="Disabled">
            <Slider className="w-full" aria-label="Volume" defaultValue={40} disabled />
          </SampleState>
          <SampleState label="Marks">
            <Slider className="w-full" aria-label="Dynamics" marks={DYNAMICS} defaultValue={50} />
          </SampleState>
          <SampleState label="Marks only (step null)">
            <Slider className="w-full" aria-label="Dynamics" marks={DYNAMICS} step={null} defaultValue={75} />
          </SampleState>
          <SampleState label="Dots, step 10">
            <Slider className="w-full" aria-label="Volume" dots step={10} defaultValue={40} />
          </SampleState>
          <SampleState label="Tooltip formatter, always open">
            <Slider
              className="mt-8 w-full"
              aria-label="Volume"
              defaultValue={65}
              tooltip={{ ...PERCENT_TOOLTIP, open: true }}
            />
          </SampleState>
          <SampleState label="Without a tooltip">
            <Slider className="w-full" aria-label="Volume" defaultValue={20} tooltip={HIDDEN_TOOLTIP} />
          </SampleState>
          <SampleState label="Vertical">
            <div className="h-32">
              <Slider aria-label="Volume" vertical defaultValue={60} />
            </div>
            <div className="h-32">
              <Slider aria-label="Range" vertical range defaultValue={[20, 50]} />
            </div>
          </SampleState>
          <SampleState label="Range, pushable 10">
            <Slider className="w-full" aria-label="Bars" range pushable={10} defaultValue={[40, 50]} />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            min: number(0),
            max: number(100),
            step: number(1, { min: 1 }),
            range: boolean(),
            marks: boolean(),
            dots: boolean(),
            disabled: boolean()
          }}
        >
          {values => <ControlledSlider key={String(values.range)} {...values} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
