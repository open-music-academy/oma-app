import { cn } from 'cn';
import React, { useId } from 'react';
import type { ReactNode } from 'react';

/*
 * A segmented control with the props of antd's Segmented that the application uses (Phase 5, step 11): a row of
 * options on a gray track, the chosen one on white. As in antd, each option is a radio button in a radio group (the
 * arrow keys move the choice). The parts are marked with data-slot (segmented, segmented-item) and the chosen item
 * with data-selected, for the application's styles.
 */

type SegmentedOption = { label?: ReactNode; value: string | number; disabled?: boolean } | string | number;

type SegmentedProps = {
  options: SegmentedOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  className?: string;
};

function normalize(option: SegmentedOption) {
  return typeof option === 'object' ? option : { label: String(option), value: option, disabled: false };
}

function Segmented({ options, value, onChange, className }: SegmentedProps) {
  const name = useId();
  return (
    <div
      data-slot="segmented"
      role="radiogroup"
      aria-label="segmented control"
      className={cn('inline-block rounded-lg bg-[#F5F5F5] p-0.5 text-sm text-black/65 transition-all', className)}
    >
      <div className="relative flex w-full flex-row items-stretch justify-items-start">
        {options.map(normalize).map(option => {
          const isSelected = option.value === value;
          return (
            <label
              key={String(option.value)}
              data-slot="segmented-item"
              data-selected={isSelected ? '' : undefined}
              className={cn(
                'relative cursor-pointer rounded-md text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-primary-border',
                isSelected
                  ? 'bg-white text-foreground shadow-[0_1px_2px_0_rgba(0,0,0,0.03),0_1px_6px_-1px_rgba(0,0,0,0.02),0_2px_4px_0_rgba(0,0,0,0.02)]'
                  : 'hover:bg-black/6 hover:text-foreground',
                option.disabled && 'cursor-not-allowed text-disabled hover:bg-transparent hover:text-disabled'
              )}
            >
              <input
                type="radio"
                name={name}
                className="pointer-events-none absolute start-0 top-0 size-0 opacity-0"
                checked={isSelected}
                disabled={option.disabled}
                onChange={() => onChange?.(option.value)}
              />
              <div data-slot-content className="min-h-7 truncate px-[11px] leading-7">
                {option.label}
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export { Segmented };
