import { cn } from 'cn';
import React from 'react';

/*
 * The browser's color picker in the size of antd's ColorPicker trigger (Phase 5, step 11, D-063): a 32 px box with
 * a border around the color. onChange receives the color as "#rrggbb", as antd's toHexString() did. A color picker
 * library with antd's panel is an open question for after the migration (I-023).
 */

type ColorInputProps = {
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
};

function ColorInput({ value, onChange, disabled = false, className, 'aria-label': ariaLabel }: ColorInputProps) {
  return (
    <input
      type="color"
      data-slot="color-input"
      value={value}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={event => onChange?.(event.target.value)}
      className={cn(
        'inline-block size-8 shrink-0 cursor-pointer rounded-md border border-border bg-white p-[3px] align-middle transition-colors hover:border-primary-hover disabled:cursor-not-allowed disabled:opacity-50',
        '[&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0 [&::-moz-color-swatch]:rounded-sm [&::-moz-color-swatch]:border-0',
        className
      )}
    />
  );
}

export { ColorInput };
