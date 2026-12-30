import React from 'react';
import StepSlider from './step-slider.tsx';
import { usePercentageFormat } from './locale-context.jsx';

type ObjectWidthSliderProps = {
  // The width in percent
  value: number;
  onChange: (value: number) => void;
  alignOuterLabels?: boolean;
};

function ObjectWidthSlider({ value, onChange, alignOuterLabels = false }: ObjectWidthSliderProps) {
  const formatPercentage = usePercentageFormat({ integerMode: true });
  return (
    <StepSlider
      min={0}
      step={5}
      max={100}
      value={value}
      marksStep={5}
      labelsStep={20}
      onChange={onChange}
      formatter={formatPercentage}
      alignOuterLabels={alignOuterLabels}
    />
  );
}

export default ObjectWidthSlider;
