import React from 'react';
import { InputNumber, type InputNumberProps } from './input-number.tsx';
import { Select, type SelectProps } from './select.tsx';
import { noop } from '../utils/noop.ts';

const DEFAULT_NUMBER_AND_UNIT_INPUT_NUMBER_FIELD_PROPS = {};
const DEFAULT_NUMBER_AND_UNIT_INPUT_UNIT_FIELD_PROPS = {};

export type NumberAndUnit = { number: number; unit: string };

type NumberAndUnitInputProps = {
  className?: string;
  numberFieldProps?: Partial<InputNumberProps>;
  onChange?: (value: NumberAndUnit) => void;
  unitFieldProps?: Partial<SelectProps>;
  unitOptions: {
    value: string;
    label: string;
  }[];
  value: NumberAndUnit;
};

function NumberAndUnitInput({
  value,
  unitOptions,
  className = '',
  numberFieldProps = DEFAULT_NUMBER_AND_UNIT_INPUT_NUMBER_FIELD_PROPS,
  unitFieldProps = DEFAULT_NUMBER_AND_UNIT_INPUT_UNIT_FIELD_PROPS,
  onChange = noop
}: NumberAndUnitInputProps) {
  const { number, unit } = value;

  const onNumberChange = (newNumber: number | null) => {
    onChange({ ...value, number: newNumber! });
  };

  const onUnitChange = (newUnit: SelectProps['value']) => {
    onChange({ ...value, unit: newUnit as string });
  };

  return (
    <span className={className}>
      <InputNumber {...numberFieldProps} value={number} onChange={onNumberChange} />
      <Select {...unitFieldProps} value={unit} onChange={onUnitChange} options={unitOptions} />
    </span>
  );
}

export default NumberAndUnitInput;
