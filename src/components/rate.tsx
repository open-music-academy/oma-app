import { cn } from 'cn';
import React, { useState } from 'react';
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';

/*
 * A star rating with the props of antd's Rate that the application uses (Phase 5, step 11), in antd's look: five
 * 20 px stars in yellow on light gray, half stars with `allowHalf`, a preview of the value under the pointer, the arrow
 * keys change the value. As in antd, each star is a radio button. The stars are marked with data-slot="rate-star"
 * for the application's styles. The application's own props: `size="small"` draws the stars in the text size,
 * `variant="compact"` puts them 1 px apart and leaves the cursor to the surrounding element (the star rating).
 */

type RateProps = {
  value?: number | null;
  count?: number;
  allowHalf?: boolean;
  allowClear?: boolean;
  disabled?: boolean;
  character?: ReactNode;
  size?: 'default' | 'small';
  variant?: 'default' | 'compact';
  onChange?: (value: number) => void;
  className?: string;
};

function Rate({
  value,
  count = 5,
  allowHalf = false,
  allowClear = true,
  disabled = false,
  character,
  size = 'default',
  variant = 'default',
  onChange,
  className
}: RateProps) {
  const isCompact = variant === 'compact';
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const currentValue = value ?? 0;
  const shownValue = hoverValue ?? currentValue;

  const valueAt = (event: MouseEvent<HTMLElement>, index: number) => {
    if (!allowHalf) {
      return index + 1;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    return event.clientX - rect.left < rect.width / 2 ? index + 0.5 : index + 1;
  };

  const change = (newValue: number) => {
    const effectiveValue = allowClear && newValue === currentValue ? 0 : newValue;
    onChange?.(effectiveValue);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (disabled) {
      return;
    }
    const step = allowHalf ? 0.5 : 1;
    if (event.key === 'ArrowRight' && currentValue < count) {
      event.preventDefault();
      onChange?.(currentValue + step);
    } else if (event.key === 'ArrowLeft' && currentValue > 0) {
      event.preventDefault();
      onChange?.(currentValue - step);
    }
  };

  return (
    <ul
      data-slot="rate"
      tabIndex={disabled ? -1 : 0}
      className={cn('m-0 inline-block list-none p-0 text-xl leading-none text-[#FADB14] outline-none', className)}
      onKeyDown={handleKeyDown}
      onMouseLeave={() => setHoverValue(null)}
    >
      {Array.from({ length: count }, (_, index) => {
        const isFull = shownValue >= index + 1;
        const isHalf = !isFull && shownValue > index;
        return (
          <li
            key={index}
            data-slot="rate-star"
            className={cn(
              'relative inline-block',
              size === 'small' && 'text-(length:--oma-font-size)',
              isCompact ? 'not-last:me-px' : 'not-last:me-2',
              !isCompact && (disabled ? 'cursor-default' : 'cursor-pointer')
            )}
          >
            <div
              role="radio"
              aria-checked={currentValue > index}
              aria-posinset={index + 1}
              aria-setsize={count}
              tabIndex={disabled ? -1 : 0}
              className={cn(
                'transition-all duration-200 focus:outline-0 focus-visible:scale-110 focus-visible:outline-1 focus-visible:outline-[#FADB14] focus-visible:outline-dashed',
                !disabled && 'hover:scale-110'
              )}
              onClick={disabled ? undefined : event => change(valueAt(event, index))}
              onMouseMove={disabled ? undefined : event => setHoverValue(valueAt(event, index))}
            >
              <div
                className={cn(
                  'absolute start-0 top-0 h-full w-1/2 overflow-hidden transition-all duration-200 select-none',
                  isHalf ? 'text-inherit opacity-100' : 'text-black/6 opacity-0'
                )}
              >
                {character}
              </div>
              <div className={cn('transition-all duration-200 select-none', isFull ? 'text-inherit' : 'text-black/6')}>
                {character}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export { Rate };
