import { cn } from 'cn';
import React, { useMemo } from 'react';
import { Slider } from './slider.tsx';
import type { SliderProps } from './slider.tsx';
import { EXTENDED_ASPECT_RATIO } from '../domain/constants.js';
import { getHeightForAspectRatio } from '../utils/aspect-ratio-utils.js';
import { noop } from '../utils/noop.ts';

// A slider over the extended aspect ratios (from 1:1 to the widest), with a preview of the ratio in its tooltip.

type ExtendedAspectRatio = (typeof EXTENDED_ASPECT_RATIO)[keyof typeof EXTENDED_ASPECT_RATIO];

const allValues: ExtendedAspectRatio[] = Object.values(EXTENDED_ASPECT_RATIO);
const allValuesIndexByValueMap = new Map(allValues.map((value, index) => [value, index]));

type ExtendedAspectRatioPickerProps = Omit<
  SliderProps,
  'value' | 'onChange' | 'step' | 'marks' | 'min' | 'max' | 'tooltip' | 'enlargeOnTouch'
> & {
  value?: ExtendedAspectRatio;
  onChange?: (value: ExtendedAspectRatio) => void;
};

function ExtendedAspectRatioPicker({
  value = EXTENDED_ASPECT_RATIO.sixteenToNine,
  onChange = noop,
  ...sliderProps
}: ExtendedAspectRatioPickerProps) {
  const sliderMarks = useMemo(() => {
    return Object.fromEntries(
      allValues.map((val, index) => {
        const isFirstOrLast = index === 0 || index === allValues.length - 1;
        const isSpecial = val === EXTENDED_ASPECT_RATIO.sixteenToNine || val === EXTENDED_ASPECT_RATIO.fourToThree;
        const classes = cn(isSpecial && 'font-bold', !isSpecial && !isFirstOrLast && 'phone:hidden');

        return [
          index,
          <span key={index} className={classes}>
            {val}
          </span>
        ];
      })
    );
  }, []);

  const sliderTooltipFormatter = (index: number) => {
    const val = allValues[index];
    const width = 100;
    const height = getHeightForAspectRatio(width, val);

    return (
      <div className="text-white">
        <div className="mb-[5px] grid h-[70px] w-[70px] items-center justify-items-center border border-[rgba(255,255,255,0.5)] border-dotted p-1">
          <div
            style={{ width: `${width}%`, height: `${height}%` }}
            className="border border-white bg-[rgba(255,255,255,0.25)]"
          />
        </div>
        <div className="text-center">{val}</div>
      </div>
    );
  };

  const handleValueInfoIndexChange = (newIndex: number | number[]) => {
    onChange(allValues[newIndex as number]);
  };

  return (
    <Slider
      {...sliderProps}
      step={null}
      marks={sliderMarks}
      value={allValuesIndexByValueMap.get(value)}
      min={0}
      max={allValues.length - 1}
      enlargeOnTouch
      tooltip={{ formatter: sliderTooltipFormatter }}
      onChange={handleValueInfoIndexChange}
    />
  );
}

export default ExtendedAspectRatioPicker;
