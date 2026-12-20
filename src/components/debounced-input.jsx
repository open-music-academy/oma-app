import { Input } from './input.tsx';
import PropTypes from 'prop-types';
import { useDebouncedCallback } from '../ui/hooks.js';
import React, { useEffect, useRef, useState } from 'react';
import { noop } from '../utils/noop.ts';

const DEFAULT_DEBOUNCED_INPUT_API_REF = { current: null };

function DebouncedInput({
  apiRef = DEFAULT_DEBOUNCED_INPUT_API_REF,
  timeLimit = 250,
  elementType: Component = Input,
  value = '',
  onChange = noop,
  onBlur = null,
  onSearch = null,
  onPressEnter = null,
  ...props
}) {
  const actualValueRef = useRef(null);
  const [actualValue, setActualValue] = useState(value);
  const debouncedOnChange = useDebouncedCallback(onChange, timeLimit);

  actualValueRef.current = actualValue;

  apiRef.current = {
    flush: () => debouncedOnChange.flush()
  };

  useEffect(() => {
    if (value !== actualValueRef.current) {
      setActualValue(value);
    }
  }, [value]);

  const handleChange = event => {
    setActualValue(event.target.value);
    debouncedOnChange(event);
  };

  const componentProps = { ...props };

  if (onSearch) {
    componentProps.onSearch = (...args) => {
      debouncedOnChange.flush();
      onSearch(...args);
    };
  }

  if (onPressEnter) {
    componentProps.onPressEnter = (...args) => {
      debouncedOnChange.flush();
      onPressEnter(...args);
    };
  }

  if (onBlur) {
    componentProps.onBlur = (...args) => {
      debouncedOnChange.flush();
      onBlur(...args);
    };
  }

  return <Component {...componentProps} value={actualValue} onChange={handleChange} />;
}

DebouncedInput.propTypes = {
  apiRef: PropTypes.object,
  elementType: PropTypes.elementType,
  onChange: PropTypes.func,
  onBlur: PropTypes.func,
  onPressEnter: PropTypes.func,
  onSearch: PropTypes.func,
  timeLimit: PropTypes.number,
  value: PropTypes.string
};

export default DebouncedInput;
