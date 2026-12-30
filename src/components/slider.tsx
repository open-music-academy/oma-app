import { cn } from 'cn';
import React, { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Slider as SliderPrimitive, Tooltip as TooltipPrimitive } from 'radix-ui';
import { TooltipContent } from './ui/tooltip.tsx';

/*
 * A slider with the props of antd's Slider that the application uses (Phase 5, step 11), on Radix's Slider, in antd's
 * look: a 4 px rail, a round 10 px handle that grows on hover and focus, marks with dots and labels, a tooltip with
 * the (formatted) value while a handle is hovered, focused or dragged. One value or a range of two (`range`); `step`
 * null allows only the marks. onChange gets a number (an array for a range), onChangeComplete (and antd's older
 * onAfterChange) the value at the end of a drag or a key press.
 * The handles are centered on their values (Radix's thumbAlignment "center"), as in antd; the thumb itself has no
 * size and draws its handle around its center, which grows on hover without moving. Unlike antd's, the handles of a range never cross, and
 * `pushable` keeps them apart without pushing. The parts are marked with data-slot (slider, slider-rail, slider-track,
 * slider-handle, slider-mark, slider-mark-text, slider-dot) for the application's styles.
 * The application's own prop: `enlargeOnTouch` draws the handles 1.5 times as large, with a 34 px touch area, on
 * touch screens (the former mixin m-antd-slider-mobile-enhancements).
 */

export type SliderValue = number | number[];

type MarkLabel = ReactNode | { label?: ReactNode; style?: CSSProperties };

export type SliderProps = {
  min?: number;
  max?: number;
  step?: number | null;
  value?: SliderValue;
  defaultValue?: SliderValue;
  range?: boolean;
  marks?: Record<number, MarkLabel>;
  dots?: boolean;
  vertical?: boolean;
  disabled?: boolean;
  tooltip?: { formatter?: ((value: number) => ReactNode) | null; open?: boolean };
  pushable?: number;
  allowCross?: boolean;
  enlargeOnTouch?: boolean;
  // Aligns the first and the last label with the ends of the rail, so that they don't stick out
  alignOuterLabels?: boolean;
  onChange?: (value: SliderValue) => void;
  onChangeComplete?: (value: SliderValue) => void;
  onAfterChange?: (value: SliderValue) => void;
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
};

function toArray(value: SliderValue | undefined, fallback: number[]) {
  if (value === undefined || value === null) {
    return fallback;
  }
  return Array.isArray(value) ? value : [value];
}

function isMarkObject(mark: MarkLabel): mark is { label?: ReactNode; style?: CSSProperties } {
  return typeof mark === 'object' && mark !== null && !React.isValidElement(mark) && !Array.isArray(mark);
}

function getOuterLabelStyle(index: number, count: number): CSSProperties | undefined {
  if (index === count - 1) {
    return { transform: 'translateX(-100%)' };
  }
  return index === 0 ? { transform: 'translateX(0)' } : undefined;
}

function Slider({
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  range = false,
  marks,
  dots = false,
  vertical = false,
  disabled = false,
  tooltip,
  pushable,
  enlargeOnTouch = false,
  alignOuterLabels = false,
  onChange,
  onChangeComplete,
  onAfterChange,
  className,
  style,
  'aria-label': ariaLabel
}: SliderProps) {
  const [uncontrolledValues, setUncontrolledValues] = useState(() => toArray(defaultValue, range ? [min, min] : [min]));
  const values = value === undefined ? uncontrolledValues : toArray(value, uncontrolledValues);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  // As in antd, a pressed handle keeps its tooltip until the pointer is released
  useEffect(() => {
    const handlePointerUp = () => requestAnimationFrame(() => setFocusedIndex(null));
    document.addEventListener('pointerup', handlePointerUp);
    return () => document.removeEventListener('pointerup', handlePointerUp);
  }, []);

  const markValues = Object.keys(marks ?? {})
    .map(Number)
    .sort((a, b) => a - b);
  const effectiveStep = step ?? 1;

  const snap = (newValues: number[]) => {
    if (step !== null || !markValues.length) {
      return newValues;
    }
    return newValues.map(v =>
      markValues.reduce((best, mark) => (Math.abs(mark - v) < Math.abs(best - v) ? mark : best))
    );
  };

  const toResult = (newValues: number[]): SliderValue => (range ? newValues : newValues[0]);

  const handleValueChange = (newValues: number[]) => {
    const snapped = snap(newValues);
    if (value === undefined) {
      setUncontrolledValues(snapped);
    }
    onChange?.(toResult(snapped));
  };

  const handleValueCommit = (newValues: number[]) => {
    const snapped = snap(newValues);
    onChangeComplete?.(toResult(snapped));
    onAfterChange?.(toResult(snapped));
  };

  const percentOf = (v: number) => (max === min ? 0 : ((v - min) / (max - min)) * 100);
  const positionStyle = (v: number): CSSProperties =>
    vertical
      ? { bottom: `${percentOf(v)}%`, transform: 'translateY(50%)' }
      : { left: `${percentOf(v)}%`, transform: 'translateX(-50%)' };
  const [low, high] = range ? [Math.min(...values), Math.max(...values)] : [min, values[0]];
  const isActive = (v: number) => v >= low && v <= high;

  const dotValues =
    dots && step ? Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step) : [];
  const allDotValues = [...new Set([...dotValues, ...markValues])];

  const formatter = tooltip?.formatter === undefined ? (v: number) => v : tooltip.formatter;
  const lockOpen = tooltip?.open;

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      min={min}
      max={max}
      step={effectiveStep}
      value={values}
      onValueChange={handleValueChange}
      onValueCommit={handleValueCommit}
      orientation={vertical ? 'vertical' : 'horizontal'}
      disabled={disabled}
      minStepsBetweenThumbs={pushable ? pushable / effectiveStep : 0}
      thumbAlignment="center"
      className={cn(
        'group/slider relative block cursor-pointer touch-none select-none text-sm text-foreground data-disabled:cursor-not-allowed',
        vertical ? 'mx-[11px] my-[5px] h-full w-3 px-1' : 'mx-[5px] my-[11px] h-3 py-1',
        !vertical && !!markValues.length && 'mb-[30px]',
        className
      )}
      style={style}
    >
      <SliderPrimitive.Track
        data-slot="slider-rail"
        className={cn(
          'absolute block rounded-xs bg-black/4 transition-colors',
          !disabled && 'group-hover/slider:bg-black/6',
          vertical ? 'h-full w-1' : 'h-1 w-full'
        )}
      >
        <SliderPrimitive.Range
          data-slot="slider-track"
          className={cn(
            'absolute block rounded-xs transition-colors',
            disabled ? 'bg-transparent' : 'bg-primary-border group-hover/slider:bg-[#BDC3C9]',
            vertical ? 'w-1' : 'h-1'
          )}
        />
      </SliderPrimitive.Track>
      {allDotValues.length > 0 && (
        <div
          data-slot="slider-step"
          className={cn(
            'pointer-events-none absolute start-0 bg-transparent',
            vertical ? 'top-0 h-full w-1' : 'top-1 h-1 w-full',
            vertical && 'start-1'
          )}
        >
          {allDotValues.map(v => (
            <span
              key={v}
              data-slot="slider-dot"
              data-active={isActive(v) ? '' : undefined}
              className={cn(
                'pointer-events-auto absolute size-2 cursor-pointer rounded-full border-2 bg-white transition-[border-color] duration-300',
                isActive(v) ? 'border-primary-border' : 'border-border-light group-hover/slider:border-black/15',
                'group-data-disabled/slider:cursor-not-allowed group-data-disabled/slider:border-transparent',
                vertical ? '-start-0.5' : '-top-0.5'
              )}
              style={positionStyle(v)}
            />
          ))}
        </div>
      )}
      {markValues.length > 0 && (
        <div
          data-slot="slider-mark"
          className={cn('absolute start-0 top-0 text-sm', vertical ? 'start-[17px] h-full' : 'top-3 w-full')}
        >
          {markValues.map((v, markIndex) => {
            const mark = marks?.[v];
            const label = isMarkObject(mark) ? mark.label : mark;
            const markStyle = isMarkObject(mark) ? mark.style : undefined;
            const outerLabelStyle = alignOuterLabels ? getOuterLabelStyle(markIndex, markValues.length) : undefined;
            return (
              <span
                key={v}
                data-slot="slider-mark-text"
                data-slot-content
                data-active={isActive(v) ? '' : undefined}
                className={cn(
                  'absolute inline-block cursor-pointer text-center break-keep select-none group-data-disabled/slider:cursor-not-allowed',
                  'text-foreground'
                )}
                style={{ ...positionStyle(v), ...outerLabelStyle, ...markStyle }}
                onPointerDown={event => {
                  if (!disabled) {
                    event.stopPropagation();
                    const index = range
                      ? values.reduce(
                          (best, current, i) => (Math.abs(current - v) < Math.abs(values[best] - v) ? i : best),
                          0
                        )
                      : 0;
                    const newValues = values.map((current, i) => (i === index ? v : current));
                    handleValueChange(newValues);
                    handleValueCommit(newValues);
                  }
                }}
              >
                {label}
              </span>
            );
          })}
        </div>
      )}
      <TooltipPrimitive.Provider delayDuration={0}>
        {values.map((thumbValue, index) => {
          const title = formatter ? formatter(thumbValue) : null;
          const isOpen =
            !disabled
            && formatter !== null
            && title !== null
            && title !== undefined
            && (lockOpen ?? (hoveredIndex === index || focusedIndex === index));
          return (
            <TooltipPrimitive.Root key={index} open={isOpen} delayDuration={0}>
              <TooltipPrimitive.Trigger asChild>
                <SliderPrimitive.Thumb
                  data-slot="slider-handle"
                  aria-label={ariaLabel}
                  className={cn(
                    'group/handle relative block size-0 outline-none',
                    vertical ? 'start-0.5' : 'top-0.5',
                    enlargeOnTouch
                      && 'pointer-coarse:scale-150 pointer-coarse:before:absolute pointer-coarse:before:-start-[17px] pointer-coarse:before:-top-[17px] pointer-coarse:before:size-[34px] pointer-coarse:before:bg-transparent pointer-coarse:before:content-[""]'
                  )}
                  onPointerEnter={() => setHoveredIndex(index)}
                  onPointerLeave={() => setHoveredIndex(null)}
                  onPointerDown={() => setFocusedIndex(index)}
                  onFocus={() => setFocusedIndex(index)}
                  onBlur={() => setFocusedIndex(null)}
                >
                  <span
                    className={cn(
                      'absolute -start-[5px] -top-[5px] block size-2.5 rounded-full bg-white outline-0 outline-transparent transition-all duration-200',
                      'before:absolute before:-inset-0.5 before:content-[""]',
                      disabled
                        ? 'cursor-not-allowed shadow-[0_0_0_2px_#E6E6E6]'
                        : [
                            'cursor-pointer shadow-[0_0_0_2px_var(--oma-primary-border)] group-hover/slider:shadow-[0_0_0_2px_#BDC3C9]',
                            'group-hover/handle:-start-1.5 group-hover/handle:-top-1.5 group-hover/handle:size-3 group-hover/handle:shadow-[0_0_0_2.5px_var(--oma-primary)] group-hover/handle:outline-6 group-hover/handle:outline-primary/20',
                            'group-focus-visible/handle:-start-1.5 group-focus-visible/handle:-top-1.5 group-focus-visible/handle:size-3 group-focus-visible/handle:shadow-[0_0_0_2.5px_var(--oma-primary)] group-focus-visible/handle:outline-6 group-focus-visible/handle:outline-primary/20',
                            'group-active/handle:-start-1.5 group-active/handle:-top-1.5 group-active/handle:size-3 group-active/handle:shadow-[0_0_0_2.5px_var(--oma-primary)] group-active/handle:outline-6 group-active/handle:outline-primary/20'
                          ]
                    )}
                  />
                </SliderPrimitive.Thumb>
              </TooltipPrimitive.Trigger>
              <TooltipContent
                side={vertical ? 'right' : 'top'}
                sideOffset={8}
                updatePositionStrategy="always"
                className="min-w-0"
              >
                {title}
              </TooltipContent>
            </TooltipPrimitive.Root>
          );
        })}
      </TooltipPrimitive.Provider>
    </SliderPrimitive.Root>
  );
}

export { Slider };
