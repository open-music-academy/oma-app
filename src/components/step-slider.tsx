import React, { useMemo } from 'react';
import type { ReactNode } from 'react';
import { Slider } from './slider.tsx';
import type { SliderProps } from './slider.tsx';
import { range } from '../utils/array-utils.js';
import { useNumberFormat } from './locale-context.jsx';

// A slider over the values from `min` to `max` in steps of `step`, with a mark every `marksStep` and a label every
// `labelsStep`; the labels and the tooltip show the values formatted (by `formatter` or as numbers of the locale).

type StepSliderProps = Omit<SliderProps, 'min' | 'max' | 'step' | 'marks' | 'tooltip' | 'enlargeOnTouch'> & {
  min: number;
  max: number;
  step: number;
  marksStep?: number | null;
  labelsStep?: number | null;
  formatter?: ((value: number) => ReactNode) | null;
};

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
      {...sliderProps}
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
