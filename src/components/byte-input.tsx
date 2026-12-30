import React, { useEffect, useState } from 'react';
import NumberAndUnitInput, { type NumberAndUnit } from './number-and-unit-input.tsx';
import { noop } from '../utils/noop.ts';

const units = [
  { name: 'B', factor: 1 },
  { name: 'KB', factor: 1000 },
  { name: 'MB', factor: 1000000 },
  { name: 'GB', factor: 1000000000 }
];

function findOptimalUnitForValue(value: number) {
  for (let i = units.length - 1; i > 0; i -= 1) {
    const unit = units[i];
    if (value >= unit.factor && value % unit.factor === 0) {
      return unit.name;
    }
  }

  return units[0].name;
}

function getValueInUnit(value: number, unit: string) {
  return value / units.find(x => x.name === unit)!.factor;
}

function getByteValue(valueInUnit: number, unit: string) {
  return valueInUnit * units.find(x => x.name === unit)!.factor;
}

const unitOptions = units.map(unit => ({ value: unit.name, label: unit.name }));

type ByteInputProps = {
  onChange?: (value: number) => void;
  value?: number;
};

function ByteInput({ value = 0, onChange = noop }: ByteInputProps) {
  const [lastValue, setLastValue] = useState(value);
  const [lastUnit, setLastUnit] = useState(findOptimalUnitForValue(lastValue));
  const [lastValueInUnit, setLastValueInUnit] = useState(getValueInUnit(lastValue, lastUnit));

  useEffect(() => {
    if (value !== lastValue) {
      setLastValue(value);
      setLastUnit(findOptimalUnitForValue(lastValue));
      setLastValueInUnit(getValueInUnit(lastValue, lastUnit));
    }
  }, [value, lastValue, lastUnit]);

  const handleChange = ({ number, unit }: NumberAndUnit) => {
    const newByteValue = getByteValue(number, unit);
    setLastUnit(unit);
    setLastValueInUnit(number);
    setLastValue(newByteValue);
    onChange(newByteValue);
  };

  return (
    <NumberAndUnitInput
      className="ByteInput flex"
      value={{ number: lastValueInUnit, unit: lastUnit }}
      unitOptions={unitOptions}
      onChange={handleChange}
      numberFieldProps={{ className: 'w-[120px]' }}
      unitFieldProps={{ className: 'ml-control w-[80px]' }}
    />
  );
}

export default ByteInput;
