import React, { useMemo } from 'react';
import type { ReactNode } from 'react';
import { Slider } from './slider.tsx';
import type { SliderProps } from './slider.tsx';
import { range } from '../utils/array-utils.ts';
import { useNumberFormat } from './locale-context.tsx';

// A slider over the values from `min` to `max` in steps of `step`, with a mark every `marksStep` and a label every
// `labelsStep`; the labels and the tooltip show the values formatted (by `formatter` or as numbers of the locale).

// With `range`, the slider has two handles and its value is a pair
type ValueProps<Range extends boolean, Value> = {
  range?: Range;
  value?: Value;
  defaultValue?: Value;
  onChange?: (value: Value) => void;
  onChangeComplete?: (value: Value) => void;
  onAfterChange?: (value: Value) => void;
};

type StepSliderProps = Omit<
  SliderProps,
  | 'min'
  | 'max'
  | 'step'
  | 'marks'
  | 'tooltip'
  | 'enlargeOnTouch'
  | 'range'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'onChangeComplete'
  | 'onAfterChange'
> & {
  min: number;
  max: number;
  step: number;
  marksStep?: number | null;
  labelsStep?: number | null;
  formatter?: ((value: number) => ReactNode) | null;
} & (ValueProps<false, number> | ValueProps<true, number[]>);

function StepSlider({
  min,
  max,
  step,
  marksStep = null,
  labelsStep = null,
  formatter = null,
  ...sliderProps
}: StepSliderProps) {
  const formatNumber: (value: number) => ReactNode = useNumberFormat();

  const actualFormatter = formatter || formatNumber;

  const marks = useMemo(() => {
    const allValues: number[] = range({ from: min, to: max, step });
    const allMarkValues = new Set<number>(marksStep ? range({ from: min, to: max, step: marksStep }) : []);
    const allLabelValues = new Set<number>(labelsStep ? range({ from: min, to: max, step: labelsStep }) : []);

    if (allValues[allValues.length - 1] !== max) {
      throw new Error(`Max value ${max} cannot be reached from min value ${min} using step ${step}`);
    }

    return allValues.reduce<Record<number, ReactNode>>((accu, val) => {
      const shouldRenderMark = allMarkValues.has(val);
      const markLabel = allLabelValues.has(val) ? actualFormatter(val) : '';
      if (shouldRenderMark || markLabel) {
        accu[val] = <span>{markLabel}</span>;
      }
      return accu;
    }, {});
  }, [min, max, step, marksStep, labelsStep, actualFormatter]);

  return (
    <Slider
      {...(sliderProps as SliderProps)}
      min={min}
      max={max}
      step={step}
      marks={marks}
      enlargeOnTouch
      tooltip={{ formatter: actualFormatter }}
    />
  );
}

export default StepSlider;
