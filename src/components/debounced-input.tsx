import React, { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, ElementType, FocusEvent, KeyboardEvent, RefObject } from 'react';
import { Input } from './input.tsx';
import type { InputProps, TextAreaProps } from './input.tsx';
import { useDebouncedCallback } from '../ui/hooks.js';
import { noop } from '../utils/noop.ts';

// An input (or, with `elementType`, a text area) that shows every keystroke at once but reports changes only after
// `timeLimit` milliseconds without typing; blur, Enter and search report a pending change at once, and `apiRef`
// gives the parent a `flush` that does the same.

export type DebouncedInputApi = { flush: () => void };

type FieldEvent = ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;
type FieldProps = Omit<InputProps, 'value' | 'onChange' | 'onBlur' | 'onPressEnter'> &
  Pick<TextAreaProps, 'autoSize' | 'showCount' | 'variant'>;

export type DebouncedInputProps = FieldProps & {
  apiRef?: RefObject<DebouncedInputApi | null>;
  timeLimit?: number;
  elementType?: ElementType;
  value?: string;
  onChange?: (event: FieldEvent) => void;
  onBlur?: ((event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void) | null;
  onSearch?: ((value: string) => void) | null;
  onPressEnter?: ((event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void) | null;
};

const DEFAULT_API_REF: RefObject<DebouncedInputApi | null> = { current: null };

function DebouncedInput({
  apiRef = DEFAULT_API_REF,
  timeLimit = 250,
  elementType: Component = Input,
  value = '',
  onChange = noop,
  onBlur = null,
  onSearch = null,
  onPressEnter = null,
  ...props
}: DebouncedInputProps) {
  const actualValueRef = useRef<string | null>(null);
  const [actualValue, setActualValue] = useState(value);
  // The hook is JavaScript: its result is the debounced callback with a `flush` method
  const debouncedOnChange = useDebouncedCallback(onChange, timeLimit) as ((event: FieldEvent) => void) & {
    flush: () => void;
  };

  actualValueRef.current = actualValue;

  apiRef.current = {
    flush: () => debouncedOnChange.flush()
  };

  useEffect(() => {
    if (value !== actualValueRef.current) {
      setActualValue(value);
    }
  }, [value]);

  const handleChange = (event: FieldEvent) => {
    setActualValue(event.target.value);
    debouncedOnChange(event);
  };

  const withFlush = <Args extends unknown[]>(callback: ((...args: Args) => void) | null) =>
    callback
      ? (...args: Args) => {
          debouncedOnChange.flush();
          callback(...args);
        }
      : undefined;

  return (
    <Component
      {...props}
      onSearch={withFlush(onSearch)}
      onPressEnter={withFlush(onPressEnter)}
      onBlur={withFlush(onBlur)}
      value={actualValue}
      onChange={handleChange}
    />
  );
}

export default DebouncedInput;
