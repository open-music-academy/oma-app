import React from 'react';
import PropTypes from 'prop-types';
import { InputNumber } from './input-number.tsx';
import { Select } from './select.tsx';
import { noop } from '../utils/noop.ts';

const DEFAULT_NUMBER_AND_UNIT_INPUT_NUMBER_FIELD_PROPS = {};
const DEFAULT_NUMBER_AND_UNIT_INPUT_UNIT_FIELD_PROPS = {};

function NumberAndUnitInput({
  value,
  unitOptions,
  className = '',
  numberFieldProps = DEFAULT_NUMBER_AND_UNIT_INPUT_NUMBER_FIELD_PROPS,
  unitFieldProps = DEFAULT_NUMBER_AND_UNIT_INPUT_UNIT_FIELD_PROPS,
  onChange = noop
}) {
  const { number, unit } = value;

  const onNumberChange = newNumber => {
    onChange({ ...value, number: newNumber });
  };

  const onUnitChange = newUnit => {
    onChange({ ...value, unit: newUnit });
  };

  return (
    <span className={className}>
      <InputNumber {...numberFieldProps} value={number} onChange={onNumberChange} />
      <Select {...unitFieldProps} value={unit} onChange={onUnitChange} options={unitOptions} />
    </span>
  );
}

NumberAndUnitInput.propTypes = {
  className: PropTypes.string,
  numberFieldProps: PropTypes.object,
  onChange: PropTypes.func,
  unitFieldProps: PropTypes.object,
  unitOptions: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired
    })
  ).isRequired,
  value: PropTypes.shape({
    number: PropTypes.number.isRequired,
    unit: PropTypes.string.isRequired
  }).isRequired
};

export default NumberAndUnitInput;
