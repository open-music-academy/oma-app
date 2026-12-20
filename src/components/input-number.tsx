import { cn } from 'cn';
import React, { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, FocusEvent, KeyboardEvent, ReactNode, Ref } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from './icons/icons.tsx';
import { useFormItemAriaProps } from './form-item-context.ts';

/*
 * A number field with the props of antd's InputNumber that the application uses (Phase 5, step 9). It behaves like
 * antd's: typing reports a value only when it is a number within min and max (an empty field reports null); on blur
 * the field is clamped to min and max, rounded to the precision and reported again; the arrow keys and the handles
 * on the right step the value. The field has the role spinbutton with its range, as antd's had. 90 px wide unless a
 * style or class sets the width (antd's default).
 * The outer elements' display is an inline style: the application's LESS sets display on class names it passes to
 * the components, which antd's equally specific rules (loaded later) overrode unless marked !important; unlayered,
 * those LESS rules would win over Tailwind's classes, and an !important class would beat their !important ones.
 */

type NumberValue = number | null;

export type InputNumberProps = {
  value?: NumberValue;
  defaultValue?: NumberValue;
  onChange?: (value: NumberValue) => void;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  formatter?: (value: string | number | undefined) => string;
  parser?: (displayValue: string) => string | number;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  size?: 'small' | 'middle' | 'large';
  addonAfter?: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onPressEnter?: (event: KeyboardEvent<HTMLInputElement>) => void;
  ref?: Ref<HTMLInputElement>;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
  'aria-label'?: string;
};

function decimalsOf(value: number) {
  const text = String(value);
  return text.includes('e-') ? Number(text.split('e-')[1]) : (text.split('.')[1]?.length ?? 0);
}

function defaultParser(displayValue: string) {
  return displayValue.replace(/[^\d.\-eE]/g, '');
}

const SIZES = { small: 'h-6 rounded-sm', middle: 'h-8', large: 'h-10 rounded-lg text-[18px]' };

export function InputNumber({
  value,
  defaultValue = null,
  onChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  precision,
  formatter,
  parser = defaultParser,
  placeholder,
  disabled = false,
  readOnly = false,
  size = 'middle',
  addonAfter,
  className,
  style,
  onBlur,
  onPressEnter,
  ref,
  ...ownAriaProps
}: InputNumberProps) {
  const ariaProps = useFormItemAriaProps(ownAriaProps);
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<NumberValue>(defaultValue);
  const currentValue = isControlled ? value : uncontrolledValue;
  const decimals = precision ?? Math.max(decimalsOf(step), currentValue === null ? 0 : decimalsOf(currentValue));

  const format = (number: NumberValue) => {
    if (number === null || Number.isNaN(number)) {
      return '';
    }
    const text = precision === undefined ? String(number) : number.toFixed(precision);
    return formatter ? formatter(text) : text;
  };

  const [text, setText] = useState(() => format(currentValue));
  const isTyping = useRef(false);

  // The field shows the value from outside unless the user is typing in it
  // biome-ignore lint/correctness/useExhaustiveDependencies: format depends only on props that change with the value
  useEffect(() => {
    if (!isTyping.current) {
      setText(format(currentValue));
    }
  }, [currentValue, precision]);

  const report = (number: NumberValue) => {
    if (!isControlled) {
      setUncontrolledValue(number);
    }
    if (number !== currentValue) {
      onChange?.(number);
    }
  };

  const parse = (displayValue: string): NumberValue | undefined => {
    const parsed = String(parser(displayValue)).trim();
    if (parsed === '') {
      return null;
    }
    const number = Number(parsed);
    return Number.isFinite(number) ? number : undefined;
  };

  const round = (number: number) => Number(number.toFixed(precision ?? decimals));
  const clamp = (number: number) => Math.min(max, Math.max(min, number));

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    isTyping.current = true;
    setText(event.target.value);
    const number = parse(event.target.value);
    if (number === null || (number !== undefined && number >= min && number <= max)) {
      report(number);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    isTyping.current = false;
    const number = parse(text);
    let finalNumber = currentValue;
    if (number !== undefined) {
      finalNumber = number === null ? null : round(clamp(number));
    }
    setText(format(finalNumber));
    report(finalNumber);
    onBlur?.(event);
  };

  const stepBy = (direction: 1 | -1, multiplier = 1) => {
    if (disabled || readOnly) {
      return;
    }
    const base = parse(text) ?? currentValue ?? (min > 0 ? min : 0);
    const next = round(clamp(base + direction * step * multiplier));
    isTyping.current = false;
    setText(format(next));
    report(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      stepBy(event.key === 'ArrowUp' ? 1 : -1, event.shiftKey ? 10 : 1);
    } else if (event.key === 'Enter') {
      handleBlur(event as unknown as FocusEvent<HTMLInputElement>);
      onPressEnter?.(event);
    }
  };

  const handle = (direction: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={direction === 1 ? 'Increase Value' : 'Decrease Value'}
      disabled={disabled || (direction === 1 ? (currentValue ?? min) >= max : (currentValue ?? max) <= min)}
      className="flex flex-1 cursor-pointer items-center justify-center border-s border-input text-[10px] text-black/45 transition-all not-disabled:hover:flex-[1.4] not-disabled:hover:text-primary disabled:cursor-not-allowed disabled:text-black/25 [&:first-child]:border-b"
      onMouseDown={event => event.preventDefault()}
      onClick={() => stepBy(direction)}
    >
      {direction === 1 ? <ChevronUpIcon /> : <ChevronDownIcon />}
    </button>
  );

  const field = (
    <div
      data-slot="input-number"
      className={cn(
        'group/input-number relative w-[90px] overflow-hidden rounded-md border border-input bg-background text-sm text-foreground transition-all',
        'not-has-disabled:hover:border-primary-hover has-focus-visible:border-primary has-focus-visible:ring-2 has-focus-visible:ring-primary-outline has-aria-invalid:border-destructive has-aria-invalid:has-focus-visible:ring-destructive-outline',
        disabled && 'cursor-not-allowed bg-transparent text-disabled',
        SIZES[size],
        addonAfter ? 'rounded-e-none' : className
      )}
      style={{ display: 'inline-flex', ...(addonAfter ? undefined : style) }}
    >
      <input
        {...ariaProps}
        ref={ref}
        role="spinbutton"
        inputMode="decimal"
        autoComplete="off"
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuenow={currentValue ?? undefined}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        className={cn(
          'h-full w-full min-w-0 border-0 bg-transparent outline-none placeholder:text-placeholder disabled:cursor-not-allowed',
          size === 'small' ? 'px-[7px]' : 'px-[11px]'
        )}
        onChange={handleChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
      {!disabled && !readOnly && (
        <div className="absolute inset-y-0 end-0 flex w-[22px] flex-col bg-background opacity-0 transition-opacity group-hover/input-number:opacity-100 group-has-focus-visible/input-number:opacity-100">
          {handle(1)}
          {handle(-1)}
        </div>
      )}
    </div>
  );

  if (!addonAfter) {
    return field;
  }

  return (
    <span
      data-slot="input-group"
      className={cn('items-stretch', className)}
      style={{ display: 'inline-flex', ...style }}
    >
      {field}
      <span className="flex shrink-0 items-center rounded-e-md border border-s-0 border-input bg-black/2 px-[11px] text-sm">
        {addonAfter}
      </span>
    </span>
  );
}
